const dns = require('dns').promises;   // or just require('dns') in older Node
dns.setServers(['8.8.8.8', '1.1.1.1']);

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const axios = require("axios");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

/* =========================
   MongoDB Connection
========================= */
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log("MongoDB Connected"))
.catch((err) => console.log(err));

/* =========================
   Employee Schema
========================= */

const employeeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true,
        unique: true
    },

    department: {
        type: String,
        required: true
    },

    skills: {
        type: [String],
        required: true
    },

    performanceScore: {
        type: Number,
        required: true
    },

    experience: {
        type: Number,
        required: true
    }
});

const Employee = mongoose.model("Employee", employeeSchema);

/* =========================
   User Schema
========================= */

const userSchema = new mongoose.Schema({
    email: String,
    password: String
});

const User = mongoose.model("User", userSchema);

/* =========================
   AUTH APIs
========================= */

/* Signup */

app.post("/api/signup", async (req, res) => {

    try {

        const { email, password } = req.body;

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            email,
            password: hashedPassword
        });

        await user.save();

        res.json({
            message: "User Registered"
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* Login */

app.post("/api/login", async (req, res) => {

    try {

        const { email, password } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                message: "User Not Found"
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid Password"
            });
        }

        const token = jwt.sign(
            { id: user._id },
            "secretkey",
            { expiresIn: "1d" }
        );

        res.json({
            token
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* =========================
   JWT Middleware
========================= */

const verifyToken = (req, res, next) => {

    const token = req.headers.authorization;

    if (!token) {
        return res.status(401).json({
            message: "Access Denied"
        });
    }

    try {

        const verified = jwt.verify(token, "secretkey");

        req.user = verified;

        next();

    } catch (error) {

        res.status(401).json({
            message: "Invalid Token"
        });
    }
};

/* =========================
   Employee APIs
========================= */

/* Add Employee */

app.post("/api/employees", verifyToken, async (req, res) => {

    try {

        const employee = new Employee(req.body);

        await employee.save();

        res.json({
            message: "Employee Added",
            employee
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* Get All Employees */

app.get("/api/employees", verifyToken, async (req, res) => {

    try {

        const employees = await Employee.find();

        res.json(employees);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* Search Employee */

app.get("/api/employees/search", verifyToken, async (req, res) => {

    try {

        const { department } = req.query;

        const employees = await Employee.find({
            department
        });

        res.json(employees);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* Update Employee */

app.put("/api/employees/:id", verifyToken, async (req, res) => {

    try {

        const employee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        res.json(employee);

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* Delete Employee */

app.delete("/api/employees/:id", verifyToken, async (req, res) => {

    try {

        await Employee.findByIdAndDelete(req.params.id);

        res.json({
            message: "Employee Deleted"
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* =========================
   AI Recommendation API
========================= */

app.post("/api/ai/recommend", verifyToken, async (req, res) => {

    try {

        const employee = req.body;

        let recommendation = "";

        if (employee.performanceScore >= 85) {

            recommendation =
                "Promotion Recommended";

        } else if (employee.performanceScore >= 60) {

            recommendation =
                "Provide Training for Skill Improvement";

        } else {

            recommendation =
                "Needs Performance Improvement";
        }

        res.json({
            recommendation
        });

    } catch (error) {

        res.status(500).json({
            error: error.message
        });
    }
});

/* =========================
   Start Server
========================= */

app.listen(5000, () => {
    console.log("Server Running on Port 5000");
});