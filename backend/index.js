
const { randomUUID } = require("crypto");

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  DeleteCommand
} = require("@aws-sdk/lib-dynamodb");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const client = new DynamoDBClient({
  region: "ap-south-1"
});

const db = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;
const APPOINTMENTS_TABLE = process.env.APPOINTMENTS_TABLE;
const SLOTS_TABLE = process.env.SLOTS_TABLE;
const JWT_SECRET = process.env.JWT_SECRET;

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS"
};

function response(statusCode, data) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(data)
  };
}

exports.handler = async (event) => {
  try {
    const method = event.requestContext?.http?.method || "GET";
    const path = event.rawPath || "/";

    if (method === "OPTIONS") {
      return {
        statusCode: 204,
        headers,
        body: ""
      };
    }

    if (path === "/health" && method === "GET") {
      return response(200, {
        message: "MediSlot API is running successfully!"
      });
    }

    if (!USERS_TABLE || !JWT_SECRET) {
      return response(500, {
        message: "User table or authentication configuration is missing."
      });
    }

    // PATIENT SIGNUP
    if (path === "/signup" && method === "POST") {
      const body = JSON.parse(event.body || "{}");

      const fullName = String(body.fullName || body.name || "").trim();
      const email = String(body.email || "").trim().toLowerCase();
      const phone = String(body.phone || "").trim();
      const password = String(body.password || "");

      if (!fullName || !email || !phone || !password) {
        return response(400, {
          message: "Please fill in all required fields."
        });
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return response(400, {
          message: "Please enter a valid email address."
        });
      }

      if (!/^[0-9]{10}$/.test(phone)) {
        return response(400, {
          message: "Phone number must contain 10 digits."
        });
      }

      if (password.length < 8 || fullName.length > 100) {
        return response(400, {
          message: "Invalid name or password."
        });
      }

      const existingUser = await db.send(
        new GetCommand({
          TableName: USERS_TABLE,
          Key: { email }
        })
      );

      if (existingUser.Item) {
        return response(409, {
          message: "An account with this email already exists."
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = {
        email,
        fullName,
        phone,
        passwordHash,
        role: "Patient",
        createdAt: new Date().toISOString()
      };

      await db.send(
        new PutCommand({
          TableName: USERS_TABLE,
          Item: user,
          ConditionExpression: "attribute_not_exists(email)"
        })
      );

      const token = jwt.sign(
        {
          email: user.email,
          role: user.role,
          fullName: user.fullName
        },
        JWT_SECRET,
        { expiresIn: "8h" }
      );

      return response(201, {
        message: "Patient account created successfully.",
        token,
        user: {
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role
        }
      });
    }

    // LOGIN
    if (path === "/login" && method === "POST") {
      const body = JSON.parse(event.body || "{}");

      const email = String(body.email || "").trim().toLowerCase();
      const password = String(body.password || "");

      if (!email || !password) {
        return response(400, {
          message: "Email and password are required."
        });
      }

      const result = await db.send(
        new GetCommand({
          TableName: USERS_TABLE,
          Key: { email }
        })
      );

      const user = result.Item;

      if (!user || !user.passwordHash) {
        return response(401, {
          message: "Invalid email or password."
        });
      }

      const passwordMatches = await bcrypt.compare(
        password,
        user.passwordHash
      );

      if (!passwordMatches) {
        return response(401, {
          message: "Invalid email or password."
        });
      }

      const token = jwt.sign(
        {
          email: user.email,
          role: user.role,
          fullName: user.fullName
        },
        JWT_SECRET,
        { expiresIn: "8h" }
      );

      return response(200, {
        message: "Login successful.",
        token,
        user: {
          email: user.email,
          fullName: user.fullName,
          phone: user.phone,
          role: user.role
        }
      });
    }

    // CREATE APPOINTMENT
    if (path === "/appointments" && method === "POST") {
      if (!APPOINTMENTS_TABLE || !SLOTS_TABLE) {
        return response(500, {
          message: "Appointment or slot table configuration is missing."
        });
      }

      // Verify the patient's login token.
      const authHeader =
        event.headers?.authorization ||
        event.headers?.Authorization ||
        "";

      if (!authHeader.startsWith("Bearer ")) {
        return response(401, {
          message: "Please log in before booking an appointment."
        });
      }

      let loggedInUser;

      try {
        loggedInUser = jwt.verify(
          authHeader.substring(7),
          JWT_SECRET
        );
      } catch (error) {
        return response(401, {
          message: "Your login session is invalid or expired."
        });
      }

      if (loggedInUser.role !== "Patient") {
        return response(403, {
          message: "Only patients can book appointments."
        });
      }

      const body = JSON.parse(event.body || "{}");

      const patientName = String(
        loggedInUser.fullName || ""
      ).trim();

      const mobile = String(body.mobile || "").trim();
      const doctor = String(body.doctor || "").trim();
      const date = String(body.date || "").trim();
      const time = String(body.time || "").trim();

      const allowedDoctors = [
        "Dr. Sharma",
        "Dr. Das",
        "Dr. Ahmed"
      ];

      const allowedTimes = [
        "10:00 AM",
        "11:00 AM",
        "12:00 PM",
        "2:00 PM",
        "3:00 PM"
      ];

      if (
        !patientName ||
        !/^[0-9]{10}$/.test(mobile) ||
        !allowedDoctors.includes(doctor) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !allowedTimes.includes(time)
      ) {
        return response(400, {
          message: "Please provide valid appointment details."
        });
      }

      const selectedDate = new Date(`${date}T00:00:00Z`);
      const today = new Date();
      today.setUTCHours(0, 0, 0, 0);

      if (
        Number.isNaN(selectedDate.getTime()) ||
        selectedDate.toISOString().slice(0, 10) !== date ||
        selectedDate < today
      ) {
        return response(400, {
          message: "Please select a valid future date or today."
        });
      }

      const appointmentId = randomUUID();
      const slotKey = `${doctor}#${date}#${time}`;

      const appointment = {
        appointmentId,
        patientEmail: loggedInUser.email,
        patientName,
        mobile,
        doctor,
        date,
        time,
        status: "Requested",
        createdAt: new Date().toISOString()
      };

      // Reserve the selected slot only if it is still available.
      try {
        await db.send(
          new PutCommand({
            TableName: SLOTS_TABLE,
            Item: {
              slotKey,
              appointmentId,
              doctor,
              date,
              time,
              createdAt: new Date().toISOString()
            },
            ConditionExpression: "attribute_not_exists(slotKey)"
          })
        );
      } catch (error) {
        if (error.name === "ConditionalCheckFailedException") {
          return response(409, {
            message: "This appointment slot is already booked. Please choose another time."
          });
        }
        throw error;
      }

      // Save appointment details.
      try {
        await db.send(
          new PutCommand({
            TableName: APPOINTMENTS_TABLE,
            Item: appointment,
            ConditionExpression: "attribute_not_exists(appointmentId)"
          })
        );
      } catch (error) {
        // Release the reserved slot if saving the appointment fails.
        try {
          await db.send(
            new DeleteCommand({
              TableName: SLOTS_TABLE,
              Key: { slotKey },
              ConditionExpression: "appointmentId = :id",
              ExpressionAttributeValues: {
                ":id": appointmentId
              }
            })
          );
        } catch (cleanupError) {
          console.error("Slot cleanup error:", cleanupError);
        }

        throw error;
      }

      return response(201, {
        message: "Appointment booked successfully.",
        appointment
      });
    }

    return response(404, {
      message: "Route not found."
    });

  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return response(409, {
        message: "This record already exists."
      });
    }

    if (error instanceof SyntaxError) {
      return response(400, {
        message: "Invalid JSON request."
      });
    }

    console.error("MediSlot API error:", error);

    return response(500, {
      message: "Internal server error."
    });
  }
};
