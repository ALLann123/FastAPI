//The only file that talks to our backend
// Compinets never call fetch() themselves; they call the small function

//import.meta.env to read the env file
// if nothings is set we fall back to default uvicorn address
/*const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8000";
*/
const API_URL =
    import.meta.env.VITE_API_URL || "/api";

// Turn a failed response into human-readable message
// fastAPI sends errors as JSON:{detail:"..."}or a list for 422 erros
async function readError(response) {
    try {
        const body = await response.json();
        if (typeof body.detail === "string") return body.detail;
        if (Array.isArray(body.detail)) return body.detail.map((d) => d.msg).join(", ");
    } catch {
        //The body was not JSON; fall through to the generic message
    }
    return `Request failed(status ${response.status})`;
}

//One helper that every function below uses
// It adds the base URL and throws an error with a friendly message
async function request(path, options) {
    let response;

    try {
        response = await fetch(`${API_URL}${path}`, options);
    } catch {
        //fetch() itself only fails when the server cannot be reached at all
        throw new Error(`Cannot reach the backend at ${API_URL}. Is uvicorn running`)
    }
    if (!response.ok) {
        throw new Error(await readError(response))
    }

    return response;
}

//Get /health->{tts:true, translate: true, vosk:true, sherpa: false}
export async function getHealth() {
    const response = await request("/health");
    return response.json();
}

//POST /translate-> English String
export async function translateText(text) {
    const response = await request("/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" }, //we are sending a JSON
        body: JSON.stringify({ text }),
    });

    const data = await response.json();
    //access the enlish part of the JSON(Dict) object
    return data.english;
}

//POST /tts-> A blob(the WAV audio file)
export async function textToSpeech(text) {
    const response = await request("/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
    });
    return response.blob(); //binary data not JSON
}

//POST /pipeline/read-image-> {german, english}
//Files are sent as "form data" not JSON
export async function readImage(file, lang = "deu") {
    const form = new FormData();
    form.append("file", file); //field names must match the backend Parameters
    form.append("lang", lang);
    const response = await request("/pipeline/read-image", {
        method: "POST",
        body: form, //no Content-Type header:the browser sets it for us
    });

    return response.json();
}

//POST /pipeline/practice-->{english, german, english}
export async function practiceSpeaking(audioBlob, engine) {
    const form = new FormData();
    form.append("file", audioBlob, "recording.webm");
    form.append("engine", engine);
    const response = await request("/pipeline/practice", {
        method: "POST",
        body: form,
    });
    return response.json();
}
// ---------------------------------------------------------------------------
// Restaurant conversation (Part 3)
// ---------------------------------------------------------------------------

// POST /transcribe  ->  the recognised German text (a string, maybe empty)
// The same endpoint as before; here we use it to turn the user's voice into text.
export async function transcribeAudio(audioBlob, engine) {
  const form = new FormData();
  form.append("file", audioBlob, "recording.webm");
  form.append("engine", engine);
  const response = await request("/transcribe", { method: "POST", body: form });
  const data = await response.json();
  return data.text;
}

// POST /conversation/start  ->  { german, english }   (the waiter's greeting)
export async function startConversation() {
  const response = await request("/conversation/start", { method: "POST" });
  return response.json();
}

// POST /conversation/reply  ->  { guest: {german, english}, waiter: {german, english} }
// `history` is the chat so far: [{ role: "guest" | "waiter", text: "..." }, ...]
// The backend has no memory, so we send the whole history every time.
export async function conversationReply(message, history) {
  const response = await request("/conversation/reply", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, history }),
  });
  return response.json();
}