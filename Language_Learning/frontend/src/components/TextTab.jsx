import GermanCard from "./GermanCard";

export default function TextTab(){
  return (
    <section>
      <h2>
        Type &amp; Listen
      </h2>

      <p className="lead">
        Write any German text and press <strong>Listen</strong>to hear it spoken.
        Press <strong>Translate</strong> to see what it means in English
      </p>

      <GermanCard showExamples/>
    </section>
  );
}