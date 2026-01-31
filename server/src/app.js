const express = require("express");
const session = require("express-session");
const cors = require("cors");
const path = require("path");

const auth = require("./routes/auth");
const books = require("./routes/books");
const borrowers = require("./routes/borrowers");
const loans = require("./routes/loans");
const dashboard = require("./routes/dashboard");

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.use(
  session({
    secret: "CHANGE_THIS_SECRET",
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true }
  })
);

// serve frontend
app.use("/", express.static(path.join(__dirname, "..", "..", "public")));

// api
app.use("/api/auth", auth);
app.use("/api/books", books);
app.use("/api/borrowers", borrowers);
app.use("/api/loans", loans);
app.use("/api/dashboard", dashboard);

app.get("/health", (req, res) => res.json({ ok: true }));

const PORT = 3000;
app.listen(PORT, () => console.log(`✅ Server: http://localhost:${PORT}`));
