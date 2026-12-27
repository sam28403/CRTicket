import assert from "node:assert/strict";
import { test } from "node:test";

process.env.DATABASE_PATH = ":memory:";
process.env.NODE_ENV = "production";
process.env.ALLOWED_ORIGINS = "https://tickets.example";
const { default: app } = await import("./app.js");
const { default: db } = await import("./db/db.js");

test("安全接口回归（独立内存数据库）", async t => {
    const server = app.listen(0, "127.0.0.1");
    await new Promise(resolve => server.once("listening", resolve));
    t.after(() => { server.close(); db.close(); });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    const request = async (path, body, cookie, extra = {}) => {
        const response = await fetch(base + path, {
            method: body === undefined ? "GET" : "POST",
            headers: { "Content-Type": "application/json", "X-CRTicket-Request": "1", ...(cookie ? { Cookie: cookie } : {}), ...extra },
            body: body === undefined ? undefined : JSON.stringify(body),
        });
        return { status: response.status, data: await response.json(), cookie: response.headers.get("set-cookie"), headers: response.headers };
    };
    const password = "Password123";
    await t.test("跨域、CSRF、输入和错误响应", async () => {
        assert.equal((await request("/user/register", {}, null, { Origin: "https://evil.example" })).status, 403);
        assert.equal((await request("/user/register", {}, null, { "X-CRTicket-Request": "" })).status, 403);
        const allowed = await request("/user/register", { username: {}, password }, null, { Origin: "https://tickets.example" });
        assert.equal(allowed.status, 400);
        assert.equal(allowed.headers.get("access-control-allow-origin"), "https://tickets.example");
        assert.equal((await request("/user/register", { username: "long", password: "密".repeat(25) + "1" })).status, 400);
        const malformed = await fetch(base + "/user/login", { method: "POST", headers: { "Content-Type": "application/json", "X-CRTicket-Request": "1" }, body: "{" });
        assert.equal(malformed.status, 400);
        assert.equal((await malformed.json()).success, false);
        assert.equal((await request("/ticket/add", { message: "x".repeat(1024 * 1024) })).status, 413);
    });
    assert.equal((await request("/user/register", { username: "alice", password })).data.success, true);
    assert.equal((await request("/user/register", { username: "bob", password })).data.success, true);
    const alice = await request("/user/login", { username: "alice", password });
    const alice2 = await request("/user/login", { username: "alice", password });
    const bob = await request("/user/login", { username: "bob", password });
    assert.match(alice.cookie, /HttpOnly/);
    assert.match(alice.cookie, /Secure/);
    assert.equal(alice.headers.get("cache-control"), "no-store");
    const aliceId = alice.data.user.id;
    await t.test("登录状态校验拒绝缺失或失效会话，只返回当前用户的公开资料", async () => {
        assert.equal((await request("/user/session")).status, 401);
        assert.equal((await request("/user/session", undefined, "crticket_session=stale-before-restart")).status, 401);
        const session = await request("/user/session", undefined, alice.cookie);
        assert.equal(session.status, 200);
        assert.deepEqual(session.data, { success: true, user: { id: aliceId, username: "alice", avatar: null } });
    });
    await t.test("身份和车票所有权不能通过客户端字段伪造", async () => {
        assert.equal((await request(`/ticket/list/${aliceId}`)).status, 401);
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, bob.cookie)).status, 403);
        assert.equal((await request("/ticket/add", { user_id: bob.data.user.id, train_no: "X1", departure_station: "北京", price: 20 }, alice.cookie)).data.success, true);
        const list = (await request(`/ticket/list/${aliceId}`, undefined, alice.cookie)).data;
        assert.equal(list[0].user_id, aliceId);
        assert.equal((await request(`/ticket/update/${list[0].id}`, { train_no: "G1", departure_station: "篡改" }, bob.cookie)).data.success, false);
        await fetch(base + `/ticket/delete/${list[0].id}`, { method: "DELETE", headers: { Cookie: bob.cookie, "X-CRTicket-Request": "1" } });
        assert.equal(db.prepare("SELECT COUNT(*) AS count FROM tickets").get().count, 1);
        assert.equal((await request("/ticket/add", { train_no: "G1", departure_station: {} }, alice.cookie)).status, 400);
        assert.equal((await request("/ticket/add", { train_no: "G1", price: -1 }, alice.cookie)).status, 400);
        assert.equal((await request("/user/import-backup", { backup: [{} , { departure_station: {} }] }, alice.cookie)).data.data.invalid, 1);
    });
    await t.test("保存校验车次，拒绝更新时保留旧票原值", async () => {
        const legacy = { train_no: "1461", travel_date: "2026年12月27日", price: 20 };
        const { lastInsertRowid } = db.prepare(
            "INSERT INTO tickets (user_id, train_no, travel_date, price) VALUES (?, ?, ?, ?)"
        ).run(aliceId, legacy.train_no, legacy.travel_date, legacy.price);
        const path = "/ticket/update/" + lastInsertRowid;
        for (const train_no of [undefined, "1461", "G01", "V6000", "C3000", "X9999"]) {
            const ticket = { train_no, price: 50 };
            assert.equal((await request("/ticket/add", ticket, alice.cookie)).status, 400);
            assert.equal((await request(path, ticket, alice.cookie)).status, 400);
        }
        assert.equal((await request("/ticket/add", legacy, alice.cookie)).status, 400);
        assert.equal((await request("/ticket/add-batch", { tickets: [legacy] }, alice.cookie)).status, 400);
        assert.equal((await request(path, legacy, bob.cookie)).status, 400);
        for (const change of [
            { train_no: "1462" }, { travel_date: "2026年12月28日" }, { travel_date: "2026-02-30" },
        ]) {
            assert.equal((await request(path, { ...legacy, ...change }, alice.cookie)).status, 400);
        }
        const history = (await request("/ticket/list/" + aliceId, undefined, alice.cookie)).data;
        const saved = history.find(row => row.id === lastInsertRowid);
        assert.equal(saved.train_no, legacy.train_no);
        assert.equal(saved.price, legacy.price);
        const edited = await request(path, { ...legacy, price: 30 }, alice.cookie);
        assert.equal(edited.data.success, true);
        const changed = db.prepare("SELECT train_no, price FROM tickets WHERE id = ?").get(lastInsertRowid);
        assert.deepEqual(changed, { train_no: "1461", price: 30 });
        const modern = { train_no: "V6061", travel_date: "2026年12月28日" };
        assert.equal((await request(path, modern, alice.cookie)).data.success, true);
        assert.equal((await request(path, legacy, alice.cookie)).status, 400);
        assert.equal((await request("/ticket/add", { train_no: "N1998" }, alice.cookie)).data.success, true);
        const added = db.prepare("SELECT id FROM tickets WHERE train_no = 'N1998'").get();
        const update = await request("/ticket/update/" + added.id, { train_no: "V6061" }, alice.cookie);
        assert.equal(update.data.success, true);
    });
    await t.test("登出撤销当前会话并清除 Cookie，不能用原会话再次查看历史", async () => {
        const logout = await request("/user/logout", {}, alice2.cookie);
        assert.equal(logout.data.success, true);
        assert.match(logout.cookie, /crticket_session=;/);
        assert.match(logout.cookie, /Max-Age=0/);
        assert.equal((await request("/user/session", undefined, alice2.cookie)).status, 401);
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, alice2.cookie)).status, 401);
        assert.equal((await request("/user/session", undefined, alice.cookie)).status, 200);
        assert.equal((await request("/user/logout", {}, alice2.cookie)).data.success, true);
    });
    let renewed;
    await t.test("敏感操作要求密码，修改后撤销所有旧会话", async () => {
        assert.equal((await request("/user/confirm-delete", {}, alice.cookie)).status, 403);
        assert.equal((await request("/user/confirm-delete", { password: "wrong" }, alice.cookie)).status, 403);
        assert.equal((await request("/user/update-profile", { password: "Changed123" }, alice.cookie)).status, 403);
        const update = await request("/user/update-profile", { currentPassword: password, password: "Changed123" }, alice.cookie);
        assert.equal(update.data.success, true);
        renewed = update.cookie;
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, alice.cookie)).status, 401);
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, alice2.cookie)).status, 401);
        assert.equal((await request("/user/session", undefined, alice.cookie)).status, 401);
        assert.equal((await request("/user/session", undefined, renewed)).status, 200);
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, renewed)).status, 200);
        assert.equal((await request("/user/confirm-delete", { password: "Changed123" }, renewed)).data.success, true);
        assert.equal((await request(`/ticket/list/${aliceId}`, undefined, renewed)).status, 401);
        assert.equal((await request("/user/session", undefined, renewed)).status, 401);
        assert.equal(db.prepare("SELECT COUNT(*) AS count FROM tickets WHERE user_id = ?").get(aliceId).count, 0);
    });
    await t.test("认证限流", async () => {
        let response;
        for (let i = 0; i < 21; i++) response = await request("/user/login", {});
        assert.equal(response.status, 429);
        assert.ok(Number(response.headers.get("retry-after")) > 0);
    });
});
