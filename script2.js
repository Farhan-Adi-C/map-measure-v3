let wrapper = document.getElementById("map-wrapper")
let container = document.getElementById("zoom-container")
let svg = document.getElementById("indonesia-map")

let markerLayer = document.createElement("div");
markerLayer.id = "marker-layer";
markerLayer.style.cssText = `
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 100%;
 
`;
container.append(markerLayer);
 
let lineLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
lineLayer.id = "line-layer";
lineLayer.style.cssText = `
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
`;
container.insertBefore(lineLayer, markerLayer); // di bawah marker

let scale = 1;
let pointX = 0;
let pointY = 0;

let minScale = 1;
let maxScale = 5;

let start;
let isPanning = false;

let tempClick;

let points = [];
let nextId = 1;

let connectSourceId = null;
let tempConnectionData = null;

let transportMethod = {
    train: { color: "#33E339", speed: 120, cost: 500, label: "Train", offset: 0 },
    bus: { color: "#A83BE8", speed: 80, cost: 100, label: "Bus", offset: -1.2 },
    plane: { color: "#000000", speed: 800, cost: 1000, label: "plane", offset: 1.1 }
}

function updateContainer() {
    container.style.transform = `translate(${pointX}px, ${pointY}px) scale(${scale})`;
}

function limitContainer() {
    let wrapperW = wrapper.clientWidth; let wrapperH = wrapper.clientHeight;
    let containerW = container.scrollWidth; let containerH = container.scrollHeight;
    let minX = wrapperW - containerW * scale;
    let minY = wrapperH - containerH * scale;
    let maxX = 0;
    let maxY = 0;
    pointX = Math.min(maxX, Math.max(minX, pointX));
    pointY = Math.min(maxY, Math.max(minY, pointY));
}



container.addEventListener("wheel", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();

    zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? .9 : 1.1);
})

function zoomAt(x, y, zoomFactor) {
    let newScale = Math.min(maxScale, Math.max(minScale, scale * zoomFactor));

    let realX = (x - pointX) / scale;
    let realY = (y - pointY) / scale;
    pointX = x - realX * newScale;
    pointY = y - realY * newScale;
    scale = newScale;


    limitContainer()
    updateContainer();
}

window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault()

    if (e.key == "+" || e.key == "=") {
        zoomAt(container.scrollWidth / 2, container.scrollHeight / 2, 1.1);
    }
    if (e.key == "-") {
        zoomAt(container.scrollWidth / 2, container.scrollHeight / 2, .9);
    }

    if(e.code == "Space") console.log(points);
})

container.addEventListener("mousedown", (e) => {
    isPanning = true;
    start = { x: e.clientX - pointX, y: e.clientY - pointY };
})

container.addEventListener("mouseup", () => {
    isPanning = false;
})

container.addEventListener("mousemove", (e) => {
    if (!isPanning) return;

    pointX = e.clientX - start.x;
    pointY = e.clientY - start.y;
    limitContainer();
    updateContainer();
})

document.body.insertAdjacentHTML("beforeend", `
    <div id="modalKota" style="display: none; z-index: 100; background-color: rgba(0, 0, 0, .4); inset: 0; position: absolute;  align-items: center; justify-content: center;">
        <div style="width: 300px; height: auto; padding: 10px; border-radius: 5px; background-color: white; text-align: center; ">
            <div style="text-align: end;">

                <button id="closeKota" style="text-align: center; width: 25px; height: 25px; border-radius: 50%; color: white; background-color: red; border: none;">X</button>
            </div>
            <h3>Input Kota</h3>
            <div>
            
                <input type="text" id="inputKota" style="width: 95%;  height: 30px;">
            </div>

            <div style="margin-top: 10px;">
                <button id="submitKota" style="width: 150px; height: 30px; text-align: center; background-color: rgb(50, 99, 197); color: white; border-radius:5px ; font-weight: 700;">Submit</button>
            </div>


        </div>
    </div>
    `)

let modalKota = document.getElementById("modalKota");
let inputKota = document.getElementById("inputKota");
let closeKota = document.getElementById("closeKota")
let submitKota = document.getElementById("submitKota")

container.addEventListener("dblclick", (e) => {
    e.preventDefault();

    // Ambil rect SVG, bukan container
    let svgRect = svg.getBoundingClientRect();

    // Hitung posisi relatif terhadap SVG (0.0 - 1.0)
    tempClick = {
        x: (e.clientX - svgRect.left) / svgRect.width * 100,
        y: (e.clientY - svgRect.top) / svgRect.height * 100
    };

    showModal();
});

function showModal() {
    modalKota.style.display = 'flex';
    inputKota.value = ""
    inputKota.focus();
}

function closeModalKota() {
    modalKota.style.display = "none";
    inputKota.value = "";

}

submitKota.onclick = () => {
    if (!inputKota.value || inputKota.value == "") {
        inputKota.focus();
        return;
    }
    addMarker(tempClick.x, tempClick.y, inputKota.value.trim());
    closeModalKota();

}

closeKota.onclick = () => {
    closeModalKota();
}

function addMarker(xRatio, yRatio, name, otherId = null, skipSave = false) {
    let id = Number(otherId !== null ? otherId : nextId++);
    if(otherId !== null && Number(otherId) >= nextId) nextId = Number(otherId) + 1;

    let el = document.createElement("div");
    el.className = "marker-el";

    // Gunakan posisi absolute dengan persentase
    // Kita bagi x dengan scrollWidth container untuk dapat nilai 0-1, lalu dikali 100

    el.id = `marker-${id}`;
    el.style.cssText = `
        position: absolute;
        left: ${xRatio}%;
        top: ${yRatio}%;
        transform: translate(-50%, -100%);
        display: flex;
        flex-direction: column;
        align-items: center;
        z-index: 10;
    `;

    el.innerHTML = `
         <div style="border: 1px solid black; background-color: white; color: black; font-weight: 700; border-radius: 10px; padding: 5px; display: flex; align-items: center; white-space: nowrap; gap: 6px;  ">
        <span>${name}</span>
         <div style="width: 1px; height: 15px; background-color: black;"></div>
        <button class="btn-connect" style="background-color: white; border: none;">🔗</button>
        <div style="width: 1px; height: 15px; background-color: black;"></div>
        <button class="btn-delete" style="border: none; background-color: red; color: white; border-radius: 50%; width: 20px; height: 20px">X</button>
    </div>
    <img src="./location3.png" style="width: 28px; height: auto; pointer-events: none;" alt="">

    `;

    markerLayer.append(el);
    let point = { id, x: xRatio, y: yRatio, name, connections: [] };
    points.push(point);

    el.querySelector(".btn-connect").addEventListener("click", (e) => {
        e.stopPropagation();
        if (connectSourceId !== null && connectSourceId !== id) finishConnect(id);
        else startConnect(id);
    })

    el.querySelector(".btn-delete").addEventListener("click", (e) => {
        e.stopPropagation();
        deleteMarker(id);
    })

    if(!skipSave) saveToStorage();

    return point;
}


document.body.insertAdjacentHTML("beforeend", `
    <div id="modalConnection" style="display: none; z-index: 100; background-color: rgba(0, 0, 0, .4); inset: 0; position: absolute;  align-items: center; justify-content: center;">
        <div style="width: 300px; height: auto; padding: 10px; border-radius: 5px; background-color: white; text-align: center; ">
            <div style="text-align: end;">

                <button id="closeConnection" style="text-align: center; width: 25px; height: 25px; border-radius: 50%; color: white; background-color: red; border: none;">X</button>
            </div>
            <h3>Connect Kota</h3>
            <div>
                <label for="inputDistance">Distance</label>
                <input type="number" id="inputDistance" style="width: 60%;  height: 30px;">
            </div>
            <div style="margin-top: 15px; ">
                <label for="inputMethod">Method</label>
                <select style="width: 60%; height: 30px;" id="inputMethod" name="inputMethod">
                    <option value="train">Train</option>
                    <option value="bus">Bus</option>
                    <option value="plane">Plane</option>
                </select>
            </div>

            <div style="margin-top: 10px;">
                <button id="submitConnection" style="width: 150px; height: 30px; text-align: center; background-color: rgb(50, 99, 197); color: white; border-radius:5px ; font-weight: 700;">Submit</button>
            </div>


        </div>
    </div>
    `)

let modalConnection = document.getElementById("modalConnection");
let closeConnection = document.getElementById("closeConnection");
let inputDistance = document.getElementById("inputDistance");
let inputMethod = document.getElementById("inputMethod");
let submitConnection = document.getElementById("submitConnection");

closeConnection.onclick = () => {
    closeModalConnection();
}

function closeModalConnection() {
    modalConnection.style.display = "none";
    inputDistance.value = ""
    inputMethod.value = "train";
    let markerEl = container.querySelector(`#marker-${connectSourceId}`);
    if(markerEl) {
        markerEl.style.filter = "";
    }

}

function showConnection() {
    modalConnection.style.display = "flex";
    inputDistance.value = ""
    inputDistance.focus();
    console.log(tempConnectionData);


}

submitConnection.onclick = () => {


    if(inputDistance.value < 0 || !inputDistance.value || inputDistance.value == "") {
        alert("masukan jarak yang valid")
        inputDistance.focus()
        return;
    }

    let distance = parseFloat(inputDistance.value);
    let methodKey = inputMethod.value;
    let thisMethod = transportMethod[methodKey];


    let {source, target} = tempConnectionData;
    source.connections.push({to: target.id, distance, mode: methodKey, color: thisMethod.color, speed: thisMethod.speed, cost: thisMethod.cost})
    target.connections.push({to: source.id, distance, mode: methodKey, color: thisMethod.color, speed: thisMethod.speed, cost: thisMethod.cost})
    drawLine(source,target, methodKey, distance)
    cancelConnect()
    saveToStorage();

}

function finishConnect(targetId) {
    if (connectSourceId == targetId) {
        cancelConnect()
        return;
    }

    let source = points.find(p => p.id == connectSourceId);
    let target = points.find(p => p.id == targetId);
    if (!source || !target) { cancelConnect(); return; }

    tempConnectionData = { source, target };
    showConnection();
}

function startConnect(sourceId) {
    if (connectSourceId == sourceId) { cancelConnect(); return };

    connectSourceId = sourceId;
    document.querySelector(`#marker-${connectSourceId}`).style.filter = "drop-shadow(0 0 8px #a855f7)";
    console.log(connectSourceId);

}

function cancelConnect() {
    if (connectSourceId !== null) {
        document.querySelector(`#marker-${connectSourceId}`).style.filter = "";;
    }
    connectSourceId = null;
    closeModalConnection()

}


function drawLine(source, target, methodKey, distance) {
    let method = transportMethod[methodKey];
    let connectKey = [source.id, target.id].sort().join("-") + `-${methodKey}`;
    // ✅ Tambahkan methodKey agar tiap mode punya key unik

    // Jangan buat garis duplikat untuk mode yang sama
    if (lineLayer.querySelector(`[data-key="${connectKey}"]`)) return;

    // Hitung vektor arah garis (dalam %)
    let dx = target.x - source.x;
    let dy = target.y - source.y;

    // Vektor normal (perpendicular) — tegak lurus dari garis tengah
    // Dinormalisasi agar panjangnya 1, lalu dikali offset
    const svgRect = lineLayer.getBoundingClientRect();
    const aspectRatio = svgRect.width / svgRect.height;

    // dy perlu disesuaikan aspect ratio saat hitung panjang vektor,
    // agar offset visual terlihat sejajar di layar
    let dxScreen = dx;
    let dyScreen = dy / aspectRatio;
    let len = Math.sqrt(dxScreen * dxScreen + dyScreen * dyScreen);

    let offsetAmount = method.offset; // satuan %, sudah didefinisikan di transportMethod

    // Vektor normal tegak lurus (dalam ruang %)
    // nx/ny dalam ruang % — dy dibagi aspectRatio untuk kompensasi visual
    let nx = (-dyScreen / len) * offsetAmount;
    let ny = (dxScreen / len) * offsetAmount / aspectRatio;

    let g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("data-key", connectKey);

    const angle = Math.atan2(dyScreen, dxScreen) * (180 / Math.PI);

    let line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", `${source.x + nx}%`);
    line.setAttribute("y1", `${source.y + ny}%`);
    line.setAttribute("x2", `${target.x + nx}%`);
    line.setAttribute("y2", `${target.y + ny}%`);
    line.setAttribute("stroke", method.color);
    line.setAttribute("stroke-width", "2");


    let midX = (source.x + target.x) / 2 + nx ;
    let midY = (source.y + target.y) / 2 + ny ;

    let textAngle = angle;
    if (textAngle > 90 || textAngle < -90) textAngle += 180;

    let text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", `${midX}%`);
    text.setAttribute("y", `${midY}%`);
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "middle");
    text.setAttribute("font-size", "11");
    text.setAttribute("font-weight", "bold");
    text.setAttribute("fill", method.color);
    text.style.transformOrigin = `${midX}% ${midY}%`;
    text.setAttribute("transform", `rotate(${textAngle})`);
    text.textContent = `${distance}`;

    g.append(line, text);
    lineLayer.append(g);
}

window.addEventListener("resize", () => {

    limitContainer();
    updateContainer();
});

function deleteMarker(id) {
    let index = points.findIndex(p => p.id == id);

    container.querySelectorAll("[data-key]").forEach(line => {
        if(line.dataset.key.split("-").includes(String(id))) line.remove();
    })

    points.forEach(point => { point.connections = point.connections.filter(p => p.to !== id) });
    container.querySelector(`#marker-${id}`).remove();
    points.splice(index, 1);
    saveToStorage()
    
}

function saveToStorage() {
    localStorage.setItem("map-points", JSON.stringify(points));
}

function loadFormStorage() {
    let data;

    try {
        data = JSON.parse(localStorage.getItem("map-points") || [])
    } catch (error) {return};

    if(!data || !data.length) return;

    points = [];
    nextId = Math.max(...data.map(p => Number(p.id))) + 1;

    data.forEach(p => {
        const pt = addMarker(p.x, p.y, p.name, p.id, true);

        pt.connections = p.connections ?? [];

    })

    let drawn = [];

    data.forEach(p => {
        (p.connections || []).forEach(conn => {
            let pairKey = [p.id, conn.to].sort().join("-") + conn.mode ;
            if(!drawn.includes(pairKey)) {
                let src = points.find(pt => Number(pt.id) == Number(p.id));
                let trt = points.find(pt => Number(pt.id) == Number(conn.to));
                if(src && trt) {
                    drawLine(src, trt, conn.mode, conn.distance);
                    drawn.push(pairKey)
                }
            }
        })
    })
}

let modalFind = document.getElementById("find-route-panel");
let inputFrom = document.getElementById("route-from")
let inputTo = document.getElementById("route-to");
let buttonSearch = document.getElementById("route-search");
let sortFastest = document.getElementById("sort-fastest");
let sortCheapest = document.getElementById("sort-cheapest");
let resultEl= document.getElementById("route-results");

inputFrom.addEventListener("input", validateRouteInput);
inputTo.addEventListener("input", validateRouteInput);


let sortMode   = "fastest";
let lastRoutes = [];

function validateRouteInput() {
    let fromVal = inputFrom.value.trim();
    let toVal = inputTo.value.trim();

    let fromPoint = getPointByName(fromVal);
    let toPoint = getPointByName(toVal);

    inputFrom.style.border = fromPoint ? "1px solid rgb(96, 247, 76)" : "1px solid rgb(202, 67, 67)"
    inputTo.style.border = toPoint ? "1px solid rgb(96, 247, 76)" : " 1px solid rgb(202, 67, 67)"

  
    let isValid = fromPoint && toPoint && fromVal.toLowerCase() !== toVal.toLowerCase();
        buttonSearch.disabled = !isValid;
        buttonSearch.style.opacity = isValid ? "1" : "0.5";
        buttonSearch.style.cursor = isValid ? "pointer": "not-allowed" 
    

}

function getPointByName(name) {
    if(!name || !name.trim()) return null;

    return points.find(p => p.name == name);
}

buttonSearch.addEventListener("click", doSearch);

function doSearch() {
    let fromPoint = getPointByName(inputFrom.value.trim());
    let toPoint = getPointByName(inputTo.value.trim());

    if(!fromPoint || !toPoint) return;

    let seen = [];
    let routes = getAllRoutes(fromPoint.id, toPoint.id).filter(r => {
        let key = r.edges.map(e => `${e.from}-${e.to}-${e.mode}`).join("|");
        return seen.includes(key) ? false: seen.push(key);
    })

    routes.sort((a, b) => {
        let sa = routeStats(a.edges), sb = routeStats(b.edges);
        return sortMode === "fastest"
            ? sa.totalDuration - sb.totalDuration
            : sa.totalCost - sb.totalCost;
    });

    lastRoutes = routes.slice(0, 10);
    renderRoutes(lastRoutes)
}

function getAllRoutes(fromId, toId) {
    fromId = Number(fromId);
    toId = Number(toId);

    let results = [];
    let queue = [{path: [fromId], edges: []}];
    let iterations = 0;

    while(queue.length > 0 && iterations++ < 2000) {
        let {path, edges} = queue.shift();
        let current = Number(path[path.length - 1]);

        if(current == toId) {
            results.push({path, edges});
            if(results.length >= 10) break;
            continue;
        }

        let point = points.find(p => Number(p.id) === current);
        if(!point) continue;

        for(let conn of point.connections) {
            let nId = Number(conn.to);
            if(path.includes(nId)) continue;

            const modeData = transportMethod[conn.mode];
            queue.push({
                path: [...path, nId], 
                edges: [...edges, {
                    from: current,
                    to: nId,
                    mode: conn.mode,
                    distance: Number(conn.distance),
                    speed: modeData.speed,
                    cost: modeData.cost * Number(conn.distance)
                }]
            })
        }
    }

    return results;
}

function routeStats(edges) {
    return edges.reduce((acc, e) => ({
        totalDuration: acc.totalDuration + e.distance / e.speed,
        totalCost:     acc.totalCost     + e.cost
    }), { totalDuration: 0, totalCost: 0 });
}

function fmtDuration(h) {
    const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
    return hh === 0 ? `${mm}m` : mm === 0 ? `${hh}h` : `${hh}h ${mm}m`;
}

function fmtCost(c) {
    return "Rp" + c.toLocaleString("id-ID");
}

function renderRoutes(routes) {
    if(!routes.length) {
           resultEl.innerHTML = `<p style="color:#888;font-size:13px;text-align:center;margin-top:12px;">Tidak ada rute ditemukan.</p>`;
        return;
    }

    resultEl.innerHTML = routes.map(r => {
        let fromName = points.find(p => p.id == r.path[0])?.name || "";
        let toName = points.find(p => p.id ==r.path[r.path.length - 1])?.name || "";
        let {totalDuration, totalCost} = routeStats(r.edges);

        let steps = r.edges.map((e, i) => {
            let fn = points.find(p => p.id == e.from)?.name || e.from;
            let tn = points.find(p => p.id == e.to)?.name || e.to;
            let m = transportMethod[e.mode];
             return `<div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#444;margin-bottom:3px;">
                <span style="width:10px;height:10px;border-radius:50%;background:${m.color};border:1px solid #ccc;flex-shrink:0;display:inline-block;"></span>
                <span>${i + 1}. ${fn} → ${tn} (${m.label})</span>
            </div>`;
        }).join("")

          return `
        <div style="background:#f9f9fb;border-radius:12px;padding:14px;margin-bottom:12px;border:1.5px solid #ede9fe;">
            <div style="font-weight:700;font-size:14px;margin-bottom:8px;">
                ${fromName} - ${toName}
                <span style="float:right;font-size:13px;font-weight:600;color:#6b7280;">${fmtDuration(totalDuration)}</span>
            </div>
            <div style="margin-bottom:8px;">${steps}</div>
            <div style="font-weight:700;font-size:13px;color:#6b21a8;">${fmtCost(totalCost)}</div>
        </div>`;

    }).join("");
}



function setSortMode(mode) {
    sortMode = mode;
    sortFastest.style.color           = mode === "fastest"  ? "#a855f7" : "#888";
    sortFastest.style.textDecoration  = mode === "fastest"  ? "underline" : "none";
    sortFastest.style.fontWeight      = mode === "fastest"  ? "700" : "600";
    sortCheapest.style.color          = mode === "cheapest" ? "#a855f7" : "#888";
    sortCheapest.style.textDecoration = mode === "cheapest" ? "underline" : "none";
    sortCheapest.style.fontWeight     = mode === "cheapest" ? "700" : "600";
    if (lastRoutes.length) doSearch();
}

sortFastest.addEventListener("click",  () => setSortMode("fastest"));
sortCheapest.addEventListener("click", () => setSortMode("cheapest"));


loadFormStorage();