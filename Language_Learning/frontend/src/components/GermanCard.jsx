import { useState } from "react";
import { translateText } from "../api.js";
import ListenButton from "./ListenButton.jsx";

/*
 The reusable "workbench" for German text. Shows
    an editable German text box, a listen button, a Translate Button and the English result

 All three tabs use it:
    - "Type & Listen" starts it empty
    - "Read an Image" and "Speak" start it dilled with what the backend found
    so the user can fix mistakes(OCR, and speech recognition are not perfect!)

 Props:
    initialGerman/initialEnglish- starting values(optional)
    showExamples -show clickable example sentences(optional)
*/

const MAX_LENGTH=2000; //same limit as the backend's TextRequest

const EXAMPLES=[
    "Guten Morgen! Wie gehts es dir?",
    "Ich möchte einen Kaffee, bitte.",
    "Wo ist der Bahnhof?",
    "Entschuldigung, sprechen Sie Englisch?",
];

export default function GermanCard({
    initialGerman="",
    initialEnglish="",
    showExamples=false,
}){
    const [german, setGerman]=useState(initialGerman);
    const [english, setEnglish]=useState(initialEnglish);
    const [translating, setTranslating]=useState(false);
    const [error, setError]=useState("");

    //Runs on every keystroke in the text box
    function handleGermanChange(event){
        //"controlled input": React owns the value
        setGerman(event.target.value);

        // the old translation no longer matches so clear it
        setEnglish("");
    }

    async function handleTranslate() {
        setError("");
        setTranslating(true);
        try{
            setEnglish(await translateText(german));
        }catch(err){
            setError(err.message);
        } finally{
            //'finally' runs whether it worked or failed
            setTranslating(false);
        }
    }

    return (
        <div className="german-card">
            <label className="label" htmlFor="german-text">
                German text 
            </label>

            <textarea
             className="textarea"
             id="german-text"
             value={german}
             onChange={handleGermanChange}
             maxLength={MAX_LENGTH}
             rows={4}
             placeholder="Type or paste German here..."
             lang="de"//helps in spelling cherckers and screen readers
            />

            <div className="counter">
                {german.length}/{MAX_LENGTH}
            </div>

            {/*Example sentences: clicking one fills the text box */}
            {showExamples && (
                <div className="examples">
                    <span className="hint">Try:</span>

                    {EXAMPLES.map((sentence)=>(
                        <button
                            key={sentence}
                            className="chip-button"
                            onClick={()=>{
                                setGerman(sentence);
                                setEnglish("");
                            }}
                        >
                            {sentence}
                        </button>
                    ))}
                </div>
            )}
            <div className="actions">
                <ListenButton text={german}/>
                <button
                    className="btn"
                    onClick={handleTranslate}
                    disabled={!german.trim()|| translating}
                >
                    {translating?"Translating...":"Translate to English"}
                </button>
            </div>

            {error && <p className="error">{error}</p>}

            {/*Only show the English box once we have a translation */}
            {english &&(
                <div className="result">
                    <span className="label">English</span>
                    <p className="result-text">{english}</p>
                </div>
            )}
        </div>
    );
}