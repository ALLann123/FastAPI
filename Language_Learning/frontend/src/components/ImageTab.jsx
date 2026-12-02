import { useState, useEffect } from "react";
import { readImage } from "../api";
import GermanCard from "./GermanCard";

/*
Feature 2:
  Upload a photo of German text->backend reads it(OCR) and translate it
*/

//Values must match what Tesseract understands("deu", "deu+eng", ...)
const LANGUAGES=[
  {value:"deu", label:"German"},
  {value:"deu+eng", label:"German+English"},
]

export default function ImageTab(){
  const [file, setFile]=useState(null); //the chosen image
  const [previewUrl, setPreviewUrl]=useState(""); //temporary URL to show it
  
  const [lang, setLang]=useState("deu");
  const [loading, setLoading]=useState(false);
  const [error, setError]=useState("")
  const [result, setResult]=useState(null);  //{german, english, id}
  const [dragging, setDragging]=useState(false);  //highlights the drop zone

  /*
  Whenever file changes, make a preview URL. The function we return
  is the "cleanup": frees the old URL before the next one is made
   */
  useEffect(()=>{
    if(!file)return;
    const url=URL.createObjectURL(file);
    setPreviewUrl(url);
    return ()=>URL.revokeObjectURL(url);
  }, [file]);

  //Shared by the file picker AND drag-and-drop
  function chooseFile(newFile){
    if(!newFile) return;
    if(!newFile.type.startsWith("image/")){
      setError("Please choose an image file(JPG, PNG,....)");
      return;
    }

    setError("")
    setResult(null)//forget the previous result
    setFile(newFile);
  }

  function handleDrop(event){
    //otherwise the browser would open the image
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  }

  async function handleRead() {
    setError("");
    setLoading(true);
    try{
      const data=await readImage(file, lang);

      if(!data.german){
        setError("No text was found. Try a Sharper photo with dark text on a light background");
        setResult(null);
      } else{
        //'id' changes every time, so GermanCard restarts with the new text
        setResult({...data, id:Date.now() });
      }
    } catch(err){
      setError(err.message);
    } finally{
      setLoading(false);
    }
  }

  return (
    <section>
      <h2>Read an Image</h2>

      <p className="lead">
        Upload a photo of a German sign, menu or page. We will pull out the text, translate it, 
        and let you hear it.
      </p>

      {/*The whole Box is <label> so clicking it opens the file picker*/}

      <label
        className={dragging?"dropzone dragging":"dropzone"}
        onDragOver={(e)=>{
          e.preventDefault(); //required or the browser refuses the drop
          setDragging(true);
        }}
        onDragLeave={()=>setDragging(false)}
        onDrop={handleDrop}
      >
        <input
         type="file"
         accept="image/*"
         onChange={(e)=>chooseFile(e.target.files[0])}
         hidden
        />

        {file?(
          <>
          <img src={previewUrl} alt="Your upload" className="preview"/>
          <span className="hint">{file.name}· click to change </span>
          </>
        ):(
          <>
            <span className="drop-icon" aria-hidden="true">▣</span>
            <strong>Drop an image here</strong>
            <span className="hint">or click to choose a file</span>
          </>
        )}
      </label>

      <div className="actions">
        <label className="inline-field">
          <span className="label">Language in the Picture</span>
          <select className="select" value={lang} onChange={(e)=> setLang(e.target.value)}>
            {LANGUAGES.map((l)=>(
            <option value={l.value} key={l.value}>
              {l.label}
            </option>
            ))}
          </select>
        </label>

        <button className="btn primary" onClick={handleRead} disabled={!file || loading}>
          {loading?"Reading...":"Read text"}
        </button>
      </div>

      {error && <p className="error">{error}</p>}

      {/*Key trick: When the key changes, React throws the old GermanCard away 
          and builds a fresh one, so it picks up the new initial values
        */}

      {result &&(
        <GermanCard
          key={result.id}
          initialGerman={result.german}
          initialEnglish={result.english}
        />
      )}
    </section>
  );
}