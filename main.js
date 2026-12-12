
const mapContainer = document.getElementById("map-container")
const mapArea = document.getElementById("map-area")

let initialScreenCenterX = 0
let initialScreenCenterY = 0

let mapTargetOffsetX = 0
let mapTargetOffsetY = 0

let mapOffsetX = 0
let mapOffsetY = 0

let mapStartDragMouseX = 0
let mapStartDragMouseY = 0

let mapStartDragOffsetX = 0
let mapStartDragOffsetY = 0

let mapIsDragging = false

let mapTargetScale = 1.0
let mapScale = mapTargetScale

function initializeState() {
    const mapScreenRect = mapContainer.getBoundingClientRect()

    const mapScreenCenterX = mapScreenRect.left + 0.5*mapScreenRect.width
    const mapScreenCenterY = mapScreenRect.top + 0.5*mapScreenRect.height

    initialScreenCenterX = mapScreenCenterX
    initialScreenCenterY = mapScreenCenterY
}

initializeState()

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
        let delta = event.deltaY / Math.abs(event.deltaY)

        delta = Math.max(-1, Math.min(1, delta))

        const zoomFactor = (1.0 - 0.05*delta)
        const lastTargetScale = mapTargetScale

        mapTargetScale *= zoomFactor
        mapTargetScale = Math.min(Math.max(mapTargetScale, 0.5), 2)

        const scaleChange = mapTargetScale - lastTargetScale

        const mapScreenCenterX = initialScreenCenterX + mapTargetOffsetX
        const mapScreenCenterY = initialScreenCenterY + mapTargetOffsetY

        const mouseRelativeX = event.clientX - mapScreenCenterX
        const mouseRelativeY = event.clientY - mapScreenCenterY

        mapTargetOffsetX -= mouseRelativeX * scaleChange
        mapTargetOffsetY -= mouseRelativeY * scaleChange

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

    const offsetLerpPercent = 1 - Math.pow(Math.pow(0.5, timestep), 10.0)
    const deltaOffsetX = (mapTargetOffsetX - mapOffsetX) * offsetLerpPercent
    const deltaOffsetY = (mapTargetOffsetY - mapOffsetY) * offsetLerpPercent

    mapOffsetX += deltaOffsetX
    mapOffsetY += deltaOffsetY

    shouldRequestMoreFrames |= (Math.abs(deltaOffsetX) > 0.0001)
    shouldRequestMoreFrames |= (Math.abs(deltaOffsetY) > 0.0001)

    const transformString =
        'translate3d(' +
            (mapOffsetX) + 'px,' +
            (mapOffsetY) + 'px,' +
            '0px' +
        ')' +
        ' ' +
        'scale(' + mapScale + ')'

    // NOTE(Minh): Scale

    const scaleLerpPercent = 1 - Math.pow(Math.pow(0.5, timestep), 8.0)
    const deltaScale = (mapTargetScale - mapScale) * scaleLerpPercent

    mapScale += deltaScale

    shouldRequestMoreFrames |= (Math.abs(deltaScale) > 0.0001)

    mapContainer.style["transform"] = transformString

    if (shouldRequestMoreFrames) {
        requestAnimationFrame(updateAnimations)
    }
}

requestAnimationFrame(updateAnimations)

