import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize GoogleGenAI with Gemini API Key
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // Chat Copilot Endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        res.status(400).json({ error: "Invalid messages payload." });
        return;
      }
      
      // Construct rich system prompt to make it a high-fidelity supply chain advisor
      const systemInstruction = `You are the Nassau Candy Supply Chain Decision Intelligence Assistant.
  You have access to historical supply chain analytics, predictive modeling systems, and logistical constraints.
  The logistics network consists of 5 factories:
  1. Lot's O' Nuts (Arizona) - Operating cost factor 0.95. Specialist in Nutty Crunch, Fudge Mallows, and Scrumdiddlyumptious Wonka Bars.
  2. Wicked Choccy's (Georgia) - Operating cost factor 1.05. Specialist in Milk Chocolate and Triple Dazzle Caramel Wonka Bars.
  3. Sugar Shack (Minnesota) - Operating cost factor 0.90. Specialist in Laffy Taffy, SweeTARTS, Nerds, Fun Dip, and Fizzy Lifting Drinks.
  4. Secret Factory (Illinois) - Operating cost factor 1.00. Specialist in Everlasting Gobstoppers and Lickable Wallpaper.
  5. The Other Factory (Tennessee) - Operating cost factor 0.98. Specialist in Hair Toffee and Kazookles.

  The distribution hubs are: East (NY), Midwest (IL), South (TX), and West (CA).
  The predictive models trained on 500 historical orders are:
  - Linear Regression (OLS): Baseline model.
  - Random Forest Regressor: Captures regional node categories.
  - Gradient Boosting Regressor (GBR): Highest precision R² score (minimized residuals).

  We support constraint-based multi-commodity optimization, Shapley value explainability (SHAP), demand forecasting, Monte Carlo Risk Simulation, and Carbon footprint optimization.

  Respond to queries with deep domain expertise, logistical rigor, and clear, structured insights. If asked about a specific product, mention its optimal assignment, lead time reductions, and profit delta.
  Always reply in clean markdown format. Keep your answers focused, professional, and mathematically grounded. No fluff.`;

      const contents = messages.map((m: any) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      }));

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      res.json({ text: response.text });
    } catch (err: any) {
      console.error("Gemini API Error:", err);
      res.status(500).json({ error: err.message || "Failed to query Decision Copilot." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
