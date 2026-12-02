//Small coloured chips showing which backend features are ready
//Props(inputs from the parent):
//  health-the object from GET /health, or null
// error-text to show if backend cannot be reached
// onRefresh-function to call when the user clicks refresh

//which /health keys to show, and the friendly names for them
const FEATURES=[
    {key: "tts", label:"Voice"},
    {key:"translate", label:"Translator"},
    {key:"vosk", label:"Vosk"},
    {key:"sherpa", label:"sherpa-onnx"},
];

export default function StatusBar({health, error, onRefresh}){
    return (
        <section className="status" aria-live="polite">
            {/* Case 1: the backend could not be reached*/}
            {error&&(
                <span className="chip bad">
                    <i className="dot"/>Backend offline
                </span>
            )}

            {/*Case 2: still waiting for the first answer */}
            {!error && !health && <span className="chip">Checking backend...</span>}

            {/*Case 3: we have an answer, so show one chip per feature */}

            {health &&
                FEATURES.map(({key, label})=>(
                    <span key={key} className={health[key]?"chip ok" : "chip bad"}>
                        <i className="dot"/>{label}
                    </span>
                ))
            }

            <button className="link-button" onClick={onRefresh}>
                Refresh
            </button>

            {error && <p className="status-error">{error}</p>}
        </section>
    );
}