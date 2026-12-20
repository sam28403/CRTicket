import leftTicketRoutes from "./routes/leftTicket.js";
import trainInfoRoutes from "./routes/trainInfo.js";
import travelCards from "./routes/travelCards.js";
import lltTrainsRoutes from "./routes/lltTrains.js";
import ticketSamplesRoutes from "./routes/ticketSamples.js";
import stationRoutes from "./routes/station.js";
import { loadLltDatabase } from "./routes/lltskb.js";

export function initializeRailwayData() {
    loadLltDatabase({ refresh: true }).catch(() => {});
}

export function installRailwayRoutes(app) {
    app.use("/api/left-ticket", leftTicketRoutes);
    app.use("/api/train-info", trainInfoRoutes);
    app.use("/api/travel-cards", travelCards);
    app.use("/api/llt-trains", lltTrainsRoutes);
    app.use("/api/ticket-samples", ticketSamplesRoutes);
    app.use("/api/station", stationRoutes);
}
