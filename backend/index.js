
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand
} = require("@aws-sdk/lib-dynamodb");

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const client = new DynamoDBClient({
  region: "ap-south-1"
});

const db = DynamoDBDocumentClient.from(client);

const USERS_TABLE = process.env.USERS_TABLE;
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
      console.error("Required environment variables are missing.");
      return response(500, {
        message: "Server configuration error"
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

      if (password.length < 8) {
        return response(400, {
          message: "Password must be at least 8 characters."
        });
      }

      if (fullName.length > 100) {
        return response(400, {
          message: "Name is too long."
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

    return response(404, {
      message: "Route not found."
    });

  } catch (error) {
    if (error.name === "ConditionalCheckFailedException") {
      return response(409, {
        message: "An account with this email already exists."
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
