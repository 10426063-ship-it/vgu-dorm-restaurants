
const mapContainer = document.getElementById("map-container")
const mapArea = document.getElementById("map-area")

let mapTargetOffsetX = mapContainer.offsetLeft
let mapTargetOffsetY = mapContainer.offsetTop

let mapOffsetX = mapTargetOffsetX
let mapOffsetY = mapTargetOffsetY

let mapStartDragMouseX = 0
let mapStartDragMouseY = 0

let mapStartDragOffsetX = mapTargetOffsetX
let mapStartDragOffsetY = mapTargetOffsetY

let mapIsDragging= false

let mapTargetScale = 1.0
let mapScale = mapTargetScale

mapArea.addEventListener("mousedown", function(event) {
    mapIsDragging = true
    mapStartDragMouseX = event.clientX
    mapStartDragMouseY = event.clientY
    mapStartDragOffsetX = mapOffsetX
    mapStartDragOffsetY = mapOffsetY
})

mapArea.addEventListener("mouseup", function(event) {
    mapIsDragging = false
})

mapArea.addEventListener("mousemove", function(event) {
    if (mapIsDragging) {
        mapTargetOffsetX = mapStartDragOffsetX + (event.clientX - mapStartDragMouseX)
        mapTargetOffsetY = mapStartDragOffsetY + (event.clientY - mapStartDragMouseY)

        requestAnimationFrame(updateAnimations)
    }
})

mapArea.addEventListener("wheel", function(event) {
    event.preventDefault()

    if (event.deltaY != 0) {
        delta = event.deltaY / Math.abs(event.deltaY)

        mapTargetScale += delta * -0.01*Math.exp(mapTargetScale)
        mapTargetScale = Math.min(Math.max(mapTargetScale, 0.1), 4)

        requestAnimationFrame(updateAnimations)
    }
})

let start;

function updateAnimations(timestamp) {
    if (start == undefined) {
        start = timestamp
    }

    let shouldRequestMoreFrames = false

    const timestep = 0.001 * (timestamp - start)
    start = timestamp

    // NOTE(Minh): Offsets

    const offsetLerpPercent = 1 - Math.pow(0.005, timestep)
    const deltaOffsetX = (mapTargetOffsetX - mapOffsetX) * offsetLerpPercent
    const deltaOffsetY = (mapTargetOffsetY - mapOffsetY) * offsetLerpPercent

    mapOffsetX += deltaOffsetX
    mapOffsetY += deltaOffsetY

    shouldRequestMoreFrames |= (Math.abs(deltaOffsetX) > 0.001)
    shouldRequestMoreFrames |= (Math.abs(deltaOffsetY) > 0.001)

    const transformString =
        'translate3d(' +
            (mapOffsetX) + 'px,' +
            (mapOffsetY) + 'px,' +
            '0px' +
        ')' +
        ' ' +
        'scale(' + mapScale + ')'

    // NOTE(Minh): Scale

    const scaleLerpPercent = 1 - Math.pow(0.0025, timestep)
    const deltaScale = (mapTargetScale - mapScale) * scaleLerpPercent

    mapScale += deltaScale

    shouldRequestMoreFrames |= (Math.abs(deltaScale) > 0.00001)

    mapContainer.style["transform"] = transformString

    if (shouldRequestMoreFrames) {
        requestAnimationFrame(updateAnimations)
    }
}

