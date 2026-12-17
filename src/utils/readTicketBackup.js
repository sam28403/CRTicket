import { parseTicketBackup } from './ticketBackup.js'

const format = 'CRTicketEncryptedBackup'
const encoder = new TextEncoder()

function decode(text, length) {
  if (typeof text !== 'string' || text.length % 4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(text)) {
    throw new Error('加密备份数据格式错误')
  }
  const bytes = Uint8Array.fromBase64
    ? Uint8Array.fromBase64(text)
    : Uint8Array.from(atob(text), char => char.charCodeAt(0))
  if (length && bytes.length !== length) throw new Error('加密备份参数错误')
  return bytes
}

async function deriveKey(subtle, password, salt, iterations) {
  if (!password || password.length > 1024) throw new Error('备份密码长度无效')
  // Android v1 使用原始 UTF-8 密码，保留首尾空格。
  const bytes = encoder.encode(password)
  try {
    const material = await subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveKey'])
    return await subtle.deriveKey(
      { name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
      material, { name: 'AES-GCM', length: 256 }, false, ['decrypt'],
    )
  } finally {
    bytes.fill(0)
  }
}

export async function readTicketBackup(text, requestPassword) {
  let value
  try {
    value = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('无法读取备份文件，请检查 JSON 格式')
  }
  if (value?.format !== format) return parseTicketBackup(value)
  if (value.version !== 1) throw new Error('不支持此加密备份版本')
  const { kdf, cipher } = value
  if (kdf?.name !== 'PBKDF2-HMAC-SHA256' || cipher?.name !== 'AES-256-GCM'
      || !Number.isSafeInteger(kdf.iterations)
      || kdf.iterations < 100000 || kdf.iterations > 2000000) {
    throw new Error('加密备份参数错误')
  }
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new Error('当前环境无法解密，请通过 HTTPS、localhost 或桌面版导入')
  const salt = decode(kdf.salt, 16)
  const iv = decode(cipher.iv, 12)
  const data = decode(value.data)
  if (data.length < 16) throw new Error('加密备份数据不完整')
  const key = await deriveKey(subtle, await requestPassword(), salt, kdf.iterations)
  let plain
  try {
    plain = new Uint8Array(await subtle.decrypt({
      name: 'AES-GCM', iv, additionalData: encoder.encode(format + ':1'), tagLength: 128,
    }, key, data))
  } catch {
    throw new Error('备份密码错误或文件已损坏')
  }
  try {
    return parseTicketBackup(new TextDecoder('utf-8', { fatal: true }).decode(plain))
  } finally {
    plain.fill(0)
  }
}
