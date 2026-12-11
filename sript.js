javascript
const SAMPLE = [
    [0, 15, 3],
    [1, 8, 2],
    [2, 6, 1],
    [3, 10, 4],
    [4, 12, 5],
    [6, 7, 2]
];


const COLORS = [
    "#8ec5ff",
    "#ffd28a",
    "#a6e3a1",
    "#f4a9c0",
    "#c6b3ff",
    "#9eeaea",
    "#ffe08a",
    "#f7b08f",
    "#b9e07a",
    "#d0d7e2"
];


const $ = id => document.getElementById(id);

const tbody = $("proc").querySelector("tbody");



/* =========================
   PROCESS TABLE
========================= */

function addRow(at = "", bt = "", pr = "") {

    const tr = document.createElement("tr");

    tr.innerHTML =
        '<td></td>' +
        [at, bt, pr]
            .map(
                value =>
                    `<td>
                        <input
                            type="number"
                            step="1"
                            value="${value}"
                        >
                    </td>`
            )
            .join("");

    tbody.appendChild(tr);

    label();
}



function label() {

    [...tbody.rows].forEach((row, index) => {

        row.cells[0].textContent =
            "P" + (index + 1);

    });

}



function loadSample() {

    tbody.innerHTML = "";

    SAMPLE.forEach(sample => {

        addRow(...sample);

    });

}



/* =========================
   READ INPUT
========================= */

function readInput() {

    const procs = [];

    let ok = true;


    [...tbody.rows].forEach((row, index) => {

        const inputs =
            [...row.querySelectorAll("input")];

        inputs.forEach(input => {

            input.classList.remove("bad");

        });


        const [at, bt, pr] = inputs.map(input =>

            input.value === ""
                ? NaN
                : Number(input.value)

        );


        const checks = [

            Number.isFinite(at) && at >= 0,

            Number.isFinite(bt) && bt > 0,

            Number.isInteger(pr) && pr > 0

        ];


        checks.forEach((valid, index) => {

            if (!valid) {

                inputs[index]
                    .classList
                    .add("bad");

                ok = false;

            }

        });


        procs.push({

            id: index + 1,

            name: "P" + (index + 1),

            at,

            bt,

            pr

        });

    });


    return ok ? procs : null;

}



/* =========================
   CPU SCHEDULING
========================= */

function simulate(procs, algo, tq) {

    const segs = [];

    const ct = {};

    let t = 0;


    const push = (name, start, end, id) => {

        segs.push({

            name,

            start,

            end,

            id

        });

    };



    /* ROUND ROBIN */
    if (algo === "rr") {

        const order =
            [...procs].sort(
                (a, b) =>
                    a.at - b.at ||
                    a.id - b.id
            );


        const rem = {};

        procs.forEach(p => {

            rem[p.id] = p.bt;

        });


        const q = [];

        let n = 0;


        const admit = () => {

            while (
                n < order.length &&
                order[n].at <= t
            ) {

                q.push(order[n]);

                n++;

            }

        };


        while (
            Object.keys(ct).length <
            procs.length
        ) {

            admit();


            if (!q.length) {

                const nt = order[n].at;

                push(
                    "Idle",
                    t,
                    nt,
                    0
                );

                t = nt;

                continue;

            }


            const p = q.shift();


            const run =
                Math.min(
                    tq,
                    rem[p.id]
                );


            push(
                p.name,
                t,
                t + run,
                p.id
            );


            t += run;

            rem[p.id] -= run;


            admit();


            if (rem[p.id] > 0) {

                q.push(p);

            } else {

                ct[p.id] = t;

            }

        }

    }


    /* FCFS / SJF / PRIORITY */
    else {

        const left = [...procs];


        while (left.length) {

            const ready =
                left.filter(
                    p => p.at <= t
                );


            if (!ready.length) {

                const nt =
                    Math.min(
                        ...left.map(
                            p => p.at
                        )
                    );


                push(
                    "Idle",
                    t,
                    nt,
                    0
                );


                t = nt;

                continue;

            }


            const key =
                algo === "sjf"
                    ? p => p.bt
                    : algo === "prio"
                        ? p => p.pr
                        : () => 0;


            ready.sort(
                (a, b) =>
                    key(a) - key(b) ||
                    a.at - b.at ||
                    a.id - b.id
            );


            const p = ready[0];


            push(
                p.name,
                t,
                t + p.bt,
                p.id
            );


            t += p.bt;

            ct[p.id] = t;


            left.splice(
                left.indexOf(p),
                1
            );

        }

    }


    return {

        segs,

        ct

    };

}



/* =========================
   RENDER RESULTS
========================= */

const f2 = x =>
    x.toFixed(2);



function render(procs, result) {

    const { segs, ct } = result;


    const end =
        segs[segs.length - 1].end;


    const PX =
        Math.max(
            14,
            Math.min(
                40,
                820 / end
            )
        );


    const gantt = $("gantt");

    const ticks = $("ticks");


    gantt.innerHTML = "";

    ticks.innerHTML = "";


    const marks =
        new Set([0]);


    segs.forEach(segment => {

        const div =
            document.createElement("div");


        div.className =
            "seg" +
            (segment.id
                ? ""
                : " idle");


        div.textContent =
            segment.name;


        div.style.width =
            (segment.end - segment.start) *
            PX +
            "px";


        if (segment.id) {

            div.style.background =
                COLORS[
                    (segment.id - 1) %
                    COLORS.length
                ];

        }


        div.title =
            `${segment.name}: ` +
            `${segment.start}–` +
            `${segment.end} ms`;


        gantt.appendChild(div);


        marks.add(segment.start);

        marks.add(segment.end);

    });



    ticks.style.width =
        end * PX + "px";


    marks.forEach(mark => {

        const span =
            document.createElement("span");


        span.className = "tick";


        span.style.left =
            mark * PX + "px";


        span.textContent = mark;


        ticks.appendChild(span);

    });



    /* Results table */

    const resultBody =
        $("rt").querySelector("tbody");


    resultBody.innerHTML = "";


    let twt = 0;

    let ttat = 0;


    procs.forEach(process => {

        const completion =
            ct[process.id];


        const turnaround =
            completion - process.at;


        const waiting =
            turnaround - process.bt;


        twt += waiting;

        ttat += turnaround;


        resultBody.insertAdjacentHTML(

            "beforeend",

            `
            <tr>
                <td>${process.name}</td>
                <td>${process.at}</td>
                <td>${process.bt}</td>
                <td>${completion}</td>
                <td>${turnaround}</td>
                <td>${waiting}</td>
            </tr>
            `

        );

    });



    /* Summary */

    const n = procs.length;


    $("sum").innerHTML = [

        [
            "Total Waiting Time (TWT)",
            twt
        ],

        [
            "Average Waiting Time (AWT)",
            twt / n
        ],

        [
            "Total Turnaround Time (TTAT)",
            ttat
        ],

        [
            "Average Turnaround Time (ATAT)",
            ttat / n
        ]

    ]

        .map(

            ([key, value]) =>

                `
                <div>
                    ${key}

                    <b>
                        ${f2(value)} ms
                    </b>
                </div>
                `

        )

        .join("");


    $("out")
        .classList
        .remove("hidden");


    $("res")
        .classList
        .remove("hidden");

}



/* =========================
   RUN SIMULATION
========================= */

function run() {

    const error =
        $("err");


    error.textContent = "";


    const procs =
        readInput();


    if (!procs || !procs.length) {

        error.textContent =
            procs
                ? "Add at least one process."
                : "Fix the highlighted fields: " +
                  "arrival time ≥ 0, " +
                  "burst time > 0, " +
                  "priority must be a positive whole number.";

        return;

    }


    const algo =
        $("algo").value;


    const tq =
        Number($("tq").value);


    if (
        algo === "rr" &&
        !(
            Number.isInteger(tq) &&
            tq > 0
        )
    ) {

        $("tq")
            .classList
            .add("bad");


        error.textContent =
            "Time quantum must be a positive whole number.";

        return;

    }


    $("tq")
        .classList
        .remove("bad");


    const result =
        simulate(
            procs,
            algo,
            tq
        );


    render(
        procs,
        result
    );

}



/* =========================
   BUTTON EVENTS
========================= */

$("run").onclick = run;



$("add").onclick = () =>
    addRow();



$("remove").onclick = () => {

    if (tbody.rows.length > 1) {

        tbody.deleteRow(-1);

    }

};



$("reset").onclick = () => {

    loadSample();

    $("algo").value = "fcfs";

    $("tq").value = 4;

    $("tqWrap")
        .classList
        .add("hidden");

    $("err").textContent = "";

    $("out")
        .classList
        .add("hidden");

    $("res")
        .classList
        .add("hidden");

};



$("algo").onchange = () => {

    $("tqWrap")
        .classList
        .toggle(
            "hidden",
            $("algo").value !== "rr"
        );

};



/* =========================
   INITIAL LOAD
========================= */

loadSample();
