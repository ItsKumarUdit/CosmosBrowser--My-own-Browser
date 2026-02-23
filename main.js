const { app, BrowserWindow, session, ipcMain } = require("electron");
app.commandLine.appendSwitch("disable-web-security");
const path = require("path");

require("dotenv").config();

const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

ipcMain.handle("summarize-page", async (event, text) => {
  const response = await openai.chat.completions.create({
    model: "meta-llama/llama-4-scout-17b-16e-instruct",
    messages: [
      { role: "system", content: "Summarize this webpage clearly." },
      { role: "user", content: text.slice(0, 10000) }
    ]
  });

  return response.choices[0].message.content;
});




function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
     
webPreferences: {
  nodeIntegration: true,
  contextIsolation: false,
  webviewTag: true,
  backgroundThrottling: false,
  webSecurity: false // Add this if you're having CORS issues
}


  });

  win.loadFile("index.html");
  session.defaultSession.on("will-download", (event, item) => {
  const fileName = item.getFilename();
  const totalBytes = item.getTotalBytes();

  console.log("Download started:", fileName);

  item.on("updated", (event, state) => {
    if (state === "progressing") {
      const received = item.getReceivedBytes();
      const percent = ((received / totalBytes) * 100).toFixed(1);
      console.log(`Downloading ${fileName}: ${percent}%`);
    }
  });

  item.once("done", (event, state) => {
    if (state === "completed") {
      console.log("Download completed:", fileName);
    } else {
      console.log("Download failed:", state);
    }
  });
});

}

app.whenReady().then(createWindow);
ipcMain.handle("save-recording", async (event, buffer) => {
    const videosPath = app.getPath("videos");

    const filePath = path.join(
        videosPath,
        `recording-${Date.now()}.webm`
    );

    fs.writeFileSync(filePath, buffer);

    return filePath;
});
