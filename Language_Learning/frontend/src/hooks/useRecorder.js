import { useEffect, useRef, useState } from "react"

/*
A custom hook:  a functio whose name starts with 'use' and that bundles
React State + logic so any component can reuse it

Records the mic with the browsers built-in Media recorder

- const{isRecording, seconds, error, start, stop}=useRecorder()
await start();  //asks for mic permission, starts recording

const blob=await stop();  //stops, returns the recorded audio
*/

export function useRecorder() {
    //state: values that when they change make the screen update
    const [isRecording, setIsRecording] = useState(false)
    const [seconds, setSeconds] = useState(0);
    const [error, setError] = useState("")


    //Refs: Values we neeed to REMEMBER between renders but that should NOT
    //cause a re-render when they change(the recorder object, the audio pieces...)
    const recorderRef = useRef(null);
    const streamRef = useRef(null);
    const chunksRef = useRef([]);
    const timerRef = useRef(null);


    //Release the microphone and stop the timer
    function cleanup() {
        clearInterval(timerRef.current);
        streamRef.current?.getTracks().forEach((track) => track.stop()); // turns the mic light off
        streamRef.current = null;
    }

    //useEffect with [] runs once on mount; the function it returns runs on unmount
    //So if the user leaves the page mid-recording, we still free the microphone
    useEffect(() => cleanup, []);

    async function start() {
        setError("")

        try {
            //Browser pops up "Allow microphone?"Works on localhost or https only
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            const recorder = new MediaRecorder(stream);
            chunksRef.current = [];

            //The recorder hands us the audio in pieces; we collect them.
            recorder.ondataavailable = (event) => chunksRef.current.push(event.data);
            recorder.start();
            recorderRef.current = recorder;

            setSeconds(0);
            setIsRecording(true);

            //Tick the on-screen timer once per seconf
            timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000);
        } catch {
            setError("Could not use the microphone. Please allow access and try again")
        }
    }

    //Returns a promise that resolves with the finished audio(a Blob)
    function stop() {
        return new Promise((resolve) => {
            const recorder = recorderRef.current;

            if (!recorder || recorder.state === "inactive") {
                resolve(null);
                return;
            }
            //onstop fires after the last piece of audio has been delivered
            recorder.onstop = () => {
                const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
                cleanup();
                setIsRecording(false);
                resolve(blob);
            };

            recorder.stop();
        });
    }

    return { isRecording, seconds, error, start, stop }
}