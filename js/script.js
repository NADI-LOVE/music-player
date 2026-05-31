const audio = document.getElementById("audio");
const cover = document.getElementById("cover");
const title = document.getElementById("title");
const artist = document.getElementById("artist");

const prevLine = document.getElementById("prevLine");
const currentLine = document.getElementById("currentLine");
const nextLine = document.getElementById("nextLine");

const playBtn =
document.getElementById("playBtn");

const progressBar =
document.getElementById("progressBar");

const currentTimeText =
document.getElementById("currentTime");

const durationText =
document.getElementById("duration");

let lyrics = [];
let currentIndex = -1;

/* CARGAR CANCIÓN */

fetch("data/canciones.json")
.then(res => res.json())
.then(data => {

    const song = data[0];

    title.textContent = song.titulo;
    artist.textContent = song.artista;

    cover.src = song.portada;
    audio.src = song.audio;

    loadLyrics(song.letra);

    setupVisualizer();

});

/* CARGAR LETRA */

function loadLyrics(file){

    fetch(file)
    .then(res => res.text())
    .then(text => {

        lyrics = [];

        const lines = text.split("\n");

        lines.forEach(line => {

            const match =
            line.match(/\[(\d+):(\d+\.\d+)\](.*)/);

            if(match){

                const time =
                parseInt(match[1]) * 60 +
                parseFloat(match[2]);

                lyrics.push({
                    time: time,
                    text: match[3].trim()
                });

            }

        });

    });

}

/* KARAOKE */

audio.addEventListener("timeupdate", () => {

    const current = audio.currentTime;

    for(let i = 0; i < lyrics.length; i++){

        if(
            current >= lyrics[i].time &&
            (
                i === lyrics.length - 1 ||
                current < lyrics[i + 1].time
            )
        ){

            if(currentIndex !== i){

                currentIndex = i;

                updateKaraoke(i);

            }

            break;
        }
    }

});

function updateKaraoke(index){

    prevLine.textContent =
    lyrics[index - 1]?.text || "";

    currentLine.textContent =
    lyrics[index]?.text || "";

    nextLine.textContent =
    lyrics[index + 1]?.text || "";

    currentLine.animate(
    [
        {
            opacity:0,
            transform:"translateY(25px)"
        },
        {
            opacity:1,
            transform:"translateY(0)"
        }
    ],
    {
        duration:500,
        easing:"ease-out"
    });

}

/* VISUALIZADOR */

function setupVisualizer(){

    const canvas =
    document.getElementById("visualizer");

    const ctx =
    canvas.getContext("2d");

    function resizeCanvas(){

        canvas.width =
        canvas.offsetWidth;

        canvas.height =
        canvas.offsetHeight;

    }

    resizeCanvas();

    window.addEventListener(
        "resize",
        resizeCanvas
    );

    const audioContext =
    new AudioContext();

    const source =
    audioContext.createMediaElementSource(audio);

    const analyser =
    audioContext.createAnalyser();

    source.connect(analyser);
    analyser.connect(audioContext.destination);

    analyser.fftSize = 256;

    const bufferLength =
    analyser.frequencyBinCount;

    const dataArray =
    new Uint8Array(bufferLength);

    /* PLAY */

    audio.addEventListener("play", () => {

        audioContext.resume();

        cover.classList.add("rotating");

    });

    /* PAUSE */

    audio.addEventListener("pause", () => {

        cover.classList.remove("rotating");

    });

    /* END */

    audio.addEventListener("ended", () => {

        cover.classList.remove("rotating");

    });

    function draw(){

        requestAnimationFrame(draw);

        analyser.getByteFrequencyData(
            dataArray
        );

        ctx.clearRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        /* BAJOS */

        const bass =
        (
            dataArray[0] +
            dataArray[1] +
            dataArray[2] +
            dataArray[3]
        ) / 4;

        /* GLOW PORTADA */

        const glow =
        Math.max(
            20,
            bass * 0.7
        );

        cover.style.boxShadow =
        `0 0 ${glow}px rgba(255,255,255,.45)`;

        /* FONDO REACTIVO */

        document.body.style.background =
        `radial-gradient(
            circle at top,
            rgb(${80 + bass},0,120),
            #111
        )`;

        const barWidth =
        (canvas.width / bufferLength) * 1.4;

        let x = 0;

        for(let i = 0; i < bufferLength; i++){

            const value =
            dataArray[i];

            const barHeight =
            value * 1.4;

            const hue =
            i * 3;

            ctx.fillStyle =
            `hsl(${hue},100%,60%)`;

            ctx.beginPath();

            if(ctx.roundRect){

                ctx.roundRect(
                    x,
                    canvas.height/2 -
                    barHeight/2,
                    barWidth,
                    barHeight,
                    10
                );

            }else{

                ctx.rect(
                    x,
                    canvas.height/2 -
                    barHeight/2,
                    barWidth,
                    barHeight
                );

            }

            ctx.fill();

            x += barWidth + 2;

        }

    }

    draw();

}

playBtn.addEventListener("click",()=>{

    if(audio.paused){

        audio.play();

    }else{

        audio.pause();

    }

});

audio.addEventListener("play",()=>{

    playBtn.innerHTML = "⏸";

});

audio.addEventListener("pause",()=>{

    playBtn.innerHTML = "▶";

});

audio.addEventListener(
"timeupdate",
()=>{

    const progress =
    (audio.currentTime /
    audio.duration) * 100;

    progressBar.value =
    progress;

});

progressBar.addEventListener(
"input",
()=>{

    audio.currentTime =
    (progressBar.value / 100)
    * audio.duration;

});

function formatTime(sec){

    const min =
    Math.floor(sec / 60);

    const seg =
    Math.floor(sec % 60);

    return `${min}:${seg
    .toString()
    .padStart(2,"0")}`;

}

audio.addEventListener(
"loadedmetadata",
()=>{

    durationText.textContent =
    formatTime(audio.duration);

});

audio.addEventListener(
"timeupdate",
()=>{

    currentTimeText.textContent =
    formatTime(audio.currentTime);

});