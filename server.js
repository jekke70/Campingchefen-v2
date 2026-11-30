var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_vite = require("vite");
var import_path = __toESM(require("path"), 1);
var import_url = require("url");
var import_dotenv = __toESM(require("dotenv"), 1);
var import_genai = require("@google/genai");
var import_meta = {};
import_dotenv.default.config();
var __dirname = import_path.default.dirname((0, import_url.fileURLToPath)(import_meta.url));
async function startServer() {
  const app = (0, import_express.default)();
  app.use(import_express.default.json());
  const isProduction = process.env.NODE_ENV === "production";
  const apiKey = process.env.GEMINI_API_KEY;
  let ai = null;
  if (apiKey) {
    ai = new import_genai.GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  app.post("/api/ai/review", async (req, res) => {
    try {
      const { guestCount, rating, day } = req.body;
      if (!ai) {
        return res.json({
          reviews: [
            "Lite h\xF6gt gr\xE4s, men supertrevlig v\xE4rd och h\xE4rlig sj\xF6utsikt!",
            "Kaffet i kiosken r\xE4ddade morgonen. Kommer absolut tillbaka!",
            "Mysig st\xE4mning runt eldstaden ig\xE5r kv\xE4ll. Fem stj\xE4rnor i hj\xE4rtat!"
          ],
          morningEvent: {
            title: "Lugn morgon vid sj\xF6n",
            description: "Soluppg\xE5ngen speglar sig i vattnet. G\xE4sterna dricker morgonkaffe i t\xE4lt\xF6ppningarna.",
            effect: "Allt frid och fr\xF6jd."
          }
        });
      }
      const prompt = `Du \xE4r en svensk camping-AI f\xF6r spelet 'Crazy Camper: Campingchefen' (Dag ${day}). 
Generera 2-3 korta, charmiga, roliga svenska g\xE4stomd\xF6men (blandat med lite humor om svenskt sommarliv, mygg, bryggkaffe, servicehus och sj\xF6utsikt) f\xF6r en camping med ${guestCount} aktiva g\xE4ster och campingbetyg ${rating}\u2B50.
Generera dessutom en rolig morgonh\xE4ndelse (t.ex. \xE4lgbes\xF6k, mygginvasion, solskensdag eller pl\xF6tsligt svenskt sommarregn) med titel, beskrivning och spelp\xE5verkan.
Svara EXAKT som ett JSON-objekt med f\xE4ltet 'reviews' (array av str\xE4ngar) och 'morningEvent' (objekt med 'title', 'description', 'effect').`;
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });
      const jsonText = response.text || "{}";
      const parsed = JSON.parse(jsonText);
      res.json(parsed);
    } catch (err) {
      console.error("AI error:", err);
      res.status(500).json({
        reviews: [
          "Mycket trevlig st\xE4mning trots lite gr\xE4s p\xE5 tomten!",
          "Fint l\xE4ge vid sj\xF6n!"
        ],
        morningEvent: {
          title: "F\xE5gelkvitter i tallarna",
          description: "En sk\xF6n sommarmorgon vaknar campingen till liv med f\xE5gels\xE5ng.",
          effect: "Normal dag p\xE5 campingen."
        }
      });
    }
  });
  if (!isProduction) {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== "true" },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(import_express.default.static(import_path.default.resolve(__dirname, "dist")));
    app.get("*", (_req, res) => {
      res.sendFile(import_path.default.resolve(__dirname, "dist", "index.html"));
    });
  }
  const port = process.env.PORT || 3e3;
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}
startServer();
