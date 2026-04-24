const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("BFHL API Running");
});

app.post("/bfhl", (req, res) => {
    const data = req.body.data || [];

    res.json({
        is_success: true,
        user_id: "chhavitater_ddmmyyyy",
        email_id: "your_email@srmist.edu.in",
        college_roll_number: "your_roll_number",
        data_received: data
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("Server running on port " + PORT);
});