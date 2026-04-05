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
    e.preventDefault();
    
    // Dapatkan koordinat mouse relatif terhadap elemen container
    let rect = container.getBoundingClientRect();
    
    // x dan y di sini adalah koordinat "asli" di dalam peta (tanpa pengaruh zoom/pan saat ini)
    tempClick = {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale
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
    el.className = "marker-el";
    
    // Gunakan posisi absolute dengan persentase
    // Kita bagi x dengan scrollWidth container untuk dapat nilai 0-1, lalu dikali 100
    let percentX = (x / container.scrollWidth) * 100;
    let percentY = (y / container.scrollHeight) * 100;

    el.style.cssText = `
        position: absolute;
        left: ${percentX}%;
        top: ${percentY}%;
        transform: translate(-50%, -100%); /* Menjaga ujung bawah pin tepat di koordinat */
        display: flex;
        flex-direction: column;
        align-items: center;
        z-index: 10;
    `;

    el.innerHTML = `
        <div style="border: 1px solid black; background-color: white; padding: 5px; border-radius: 10px; display: flex; align-items: center; white-space: nowrap; gap: 6px;">
            <span>${name}</span>
            <button class="btn-delete" style="background: red; color: white; border: none; border-radius: 50%; cursor: pointer;">X</button>
        </div>
        <img src="./location3.png" style="width: 28px; height: auto;" alt="">
    `;

    container.append(el);
    points.push({id, x: percentX, y: percentY, name});
}

window.addEventListener("resize", () => {
    // Hitung ulang batas agar peta tidak keluar dari bingkai yang baru
    limitContainer();
    updateContainer();
});