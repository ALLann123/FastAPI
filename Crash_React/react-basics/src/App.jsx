import { useState } from "react";

function SearchBox({query, onQueryChange}){
  return <input value={query} onChange={(e)=> onQueryChange(e.target.value)}/>
}

function Results({query}){
  const fruits=['Mango', 'Banana', 'Pineapple']
  const matches=fruits.filter((f)=>f.toLowerCase().includes(query.toLowerCase()));

  return (
    <ul>
      {matches.map((f)=>(
        <li key={f}>{f}</li>
      ))}
    </ul>
  );
}

function App(){
  const [query, setQuery]=useState('');

  return (
    <>
      <SearchBox query={query} onQueryChange={setQuery}/>
      <Results query={query}/>
    </>
  );
}

export default App;