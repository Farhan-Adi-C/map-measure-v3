let wrapper = document.getElementById("map-wrapper")
let container = document.getElementById("zoom-container")
let svg = document.getElementById("indonesia-map")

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
    e.preventDefault()

    let rect = wrapper.getBoundingClientRect();
    tempClick = {x: (e.clientX - rect.x - pointX) / scale, y: (e.clientY - rect.y - pointY) / scale};
    showModal();
})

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
    if(!inputKota.value || inputKota.value == "") {
        inputKota.focus();
        return;
    }
    addMarker(tempClick.x, tempClick.y, inputKota.value.trim());
    closeModalKota();

}

closeKota.onclick = () => {
    closeModalKota();
}

function addMarker(x, y, name) {
    let id = nextId++;

    let el = document.createElement("div");
    el.className = "marker-el"
    el.dataset.id = id;
    el.style.cssText = `
        position: absolute;
        top: 0px;
        left: 0px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        z-index: 10;
    `;

    el.innerHTML = `
           <div style="border: 1px solid black; background-color: white; color: black; font-weight: 700; border-radius: 10px; padding: 5px; display: flex; align-items: center; white-space: nowrap; gap: 6px;  ">
        <span>${name}</span>
         <div style="width: 1px; height: 15px; background-color: black;"></div>
        <button class="btn-connect" style="border: none;">🔗</button>
        <div style="width: 1px; height: 15px; background-color: black;"></div>
        <button class="btn-delete" style="border: none; background-color: red; color: white; border-radius: 50%; width: 20px; height: 20px">X</button>
    </div>
    <img src="./location3.png" style="width: 28px; height: auto; pointer-events: none;" alt="">

    `;

    container.append(el);

    let rect = el.getBoundingClientRect();
    let widthRect = rect.width / scale;
    let heightRect = rect.height / scale;
    let newX = x - widthRect / 2;
    let newY = y - heightRect;

    el.style.left = `${newX}px`
    el.style.top = `${newY}px`

    let point = {id, x: newX, y: newY, name, connections: []};
    points.push(point);

}