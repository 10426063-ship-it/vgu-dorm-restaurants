
const mapContainer = document.getElementById("map-container")
const mapArea = document.getElementById("map-area")
const tooltip = document.getElementById("tooltip")
const sidebar = document.getElementById("sidebar")
const sidebarClose = document.getElementById("sidebar-close")
const searchBarInput = document.getElementById("search-bar-input")

///////////////////////////////////////////////////////////
// NOTE(Minh): Map
///////////////////////////////////////////////////////////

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

    // NOTE(Minh): Browser might remember previous session
    // input on refresh. Update the search bar accordingly.
    searchBarUpdate()
}

window.addEventListener('load', initializeState)

mapArea.addEventListener("mousedown", function(event) {
    mapArea.style.cursor = 'grabbing';

    mapIsDragging = true
    mapStartDragMouseX = event.clientX
    mapStartDragMouseY = event.clientY
    mapStartDragOffsetX = mapOffsetX
    mapStartDragOffsetY = mapOffsetY
})

mapArea.addEventListener("mouseup", function(event) {
    mapArea.style.cursor = 'grab';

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

///////////////////////////////////////////////////////////
// NOTE(Minh): Marker, tooltip, and sidebar
///////////////////////////////////////////////////////////

let tooltipTargetX = 0
let tooltipTargetY = 0

let tooltipX = 0
let tooltipY = 0

let sidebarOpened = false

// TODO(Minh): Write some kind of server that sends a json when we
// fetch for markers or something...

const markers = [
    {
        tooltipText: 'ABO - Cà Phê, Trà Sữa',
        thumbnailSrc: 'res/thumbnails/cafe_abo.jpg',
        dormDistanceMeters: 130,
        left: '24.75%',
        bottom: '65%',
        menu:
        [
            {name: 'Xôi Mặn', price: 20000},
            {name: 'Xôi Mặn Đặc Biệt', price: 25000},
            {name: 'Cơm Trứng', price: 30000},
            {name: 'Cơm Gà Chiên', price: 35000},
            {name: 'Cà Phê Sữa Đá', price: 19000},
            {name: 'Bặc Xỉu', price: 22000},
        ],
        images:
        [
            'res/thumbnails/cafe_abo.jpg',
            'res/thumbnails/mi_xao_trung.jpg',
            'res/thumbnails/dog.jpg',
            'res/thumbnails/xoi_man1.jpg',
            'res/thumbnails/xoi_man2.jpg',
        ],
        reviews:
        [
            {name: 'Alice', comment: 'The coffee was decent, and the mì xào trứng was very good.'},
            {name: 'Bob', comment: 'cute dog'},
            {name: 'Phan Cong Minh', comment: 'Good food and drinks.'}
        ],
    },

    {
        tooltipText: 'Ăn Vặt ABO',
        thumbnailSrc: 'res/thumbnails/an_vat_abo.jpg',
        dormDistanceMeters: 134,
        left: '24.5%',
        bottom: '66.25%',
        menu:
        [
            {name: 'Hamburger Bò', price: 22000},
            {name: 'Hamburger Tôm', price: 22000},
            {name: 'Hamburger Heo', price: 18000},
            {name: 'Hamburger Gà', price: 20000},
            {name: 'Hamburger Trứng', price: 15000},
            {name: 'Hamburger Xúc Xích', price: 15000},
            {name: 'Bánh Mì Chảo 30K', price: 30000},
            {name: 'Bánh Mì Chảo 35K', price: 35000},
            {name: 'Sữa Đậu Nành', price: 9000},
            {name: 'Thêm Nhân Bò', price: 14000},
            {name: 'Thêm Nhân Heo', price: 10000},
            {name: 'Thêm Nhân Gà', price: 12000},
            {name: 'Thêm Nhân Tôm', price: 14000},
            {name: 'Thêm Phô Mai', price: 6000},
            {name: 'Thêm Xúc Xích', price: 5000},
            {name: 'Thêm Trứng', price: 5000},
        ],
        images:
        [
            'res/thumbnails/an_vat_abo.jpg',
            'res/thumbnails/abo_fast_food.jpg',
        ],
        reviews:
        [
            {name: 'Phan Cong Minh', comment: 'Good hamburgers, especially the chicken hamburger. The soy milk is decent, and the Bánh Mì Chảo are pretty good.'},
        ],
    },

    {
        tooltipText: 'Kebab',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 198,
        left: '23%',
        bottom: '72%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Bánh Canh - Bún Riêu - Nước',
        thumbnailSrc: 'res/thumbnails/bun_rieu.jpg',
        dormDistanceMeters: 193,
        left: '23.25%',
        bottom: '70.75%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/bun_rieu.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Bún bò Huế Oly',
        thumbnailSrc: 'res/thumbnails/bun_bo_hue.jpg',
        dormDistanceMeters: 165,
        left: '23.75%',
        bottom: '69%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/bun_bo_hue.jpg',
            'res/thumbnails/bun_bo_nam.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Chiu Chiu Coffee',
        thumbnailSrc: 'res/thumbnails/chiu_chiu.jpg',
        dormDistanceMeters: 159,
        left: '24.15%',
        bottom: '67.5%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/chiu_chiu.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Cơm Tấm',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 163,
        left: '25.75%',
        bottom: '61%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Cơm Lâm Phát',
        thumbnailSrc: 'res/thumbnails/com_ga_chien.jpg',
        dormDistanceMeters: 263,
        left: '19%',
        bottom: '58.65%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/com_ga_chien.jpg',
        ],
        reviews:
        [
            {name: 'Phan Cong Minh', comment: 'This place has good rice with fried/grilled chicken. The free chicken broth (?) is a great bonus.'},
        ],
    },

    {
        tooltipText: 'Yum House',
        thumbnailSrc: 'res/thumbnails/yum_house_open.jpg',
        dormDistanceMeters: 297,
        left: '14%',
        bottom: '56.4%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/yum_house_open.jpg',
            'res/thumbnails/com_carry_ga.jpg',
            'res/thumbnails/yum_house.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Takoyaki',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 176,
        left: '26.2%',
        bottom: '59%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'VGU Canteen',
        thumbnailSrc: 'res/thumbnails/vgu_canteen.jpg',
        dormDistanceMeters: 84,
        left: '46.5%',
        bottom: '62%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/vgu_canteen.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'IVan Coffee & Tea',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 268,
        left: '19%',
        bottom: '71.5%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Ngọc Hân Cafe & Food',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 267,
        left: '18.25%',
        bottom: '61.75%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Cơm Tấm Bún Thịt Nướng',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 302,
        left: '27.75%',
        bottom: '52.25%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Cơm Sinh Viên',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 312,
        left: '28.25%',
        bottom: '50.25%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Bếp Steak',
        thumbnailSrc: 'res/thumbnails/bep_steak.jpg',
        dormDistanceMeters: 354,
        left: '29.75%',
        bottom: '44%',
        menu:
        [
        ],
        images:
        [
            'res/thumbnails/bep_steak.jpg',
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Cafe Tuấn Kiệt',
        thumbnailSrc: 'res/thumbnails/placeholder.jpg',
        dormDistanceMeters: 289,
        left: '13.5%',
        bottom: '59.25%',
        menu:
        [
        ],
        images:
        [
        ],
        reviews:
        [
        ],
    },

    {
        tooltipText: 'Ẩm Thực Trung Hoa',
        thumbnailSrc: 'res/thumbnails/am_thuc_trung_hoa.jpg',
        dormDistanceMeters: 302,
        left: '30.5%',
        bottom: '42%',
        menu:
        [
            {name: 'Mì Xào', price: 35000},
            {name: 'Mì Xào Trứng', price: 40000},
            {name: 'Cơm Chiên Dương Châu', price: 35000},
            {name: 'Cơm Chiên Dương Châu Trứng', price: 40000},
            {name: 'Cơm Chiên Dưa Bò', price: 35000},
            {name: 'Cơm Chiên Dưa Bò Trứng', price: 35000},
            {name: 'Mì Chiên Giòn', price: 35000},
            {name: 'Phở Xào Triều Tiên', price: 35000},
        ],
        images:
        [
            'res/thumbnails/am_thuc_trung_hoa.jpg',
        ],
        reviews:
        [
        ],
    },

];

let currentSidebarTab = 'menu'

// NOTE(Minh): 'tab' can be:
//      + "menu"
//      + "images"
//      + "reviews"
function changeSidebarTabContent(tab, marker) {
    const sidebarTabContent = document.getElementById("sidebar-tab-content")

    const sidebarMenuTab = document.getElementById("sidebar-menu-tab")
    const sidebarImagesTab = document.getElementById("sidebar-images-tab")
    const sidebarReviewsTab = document.getElementById("sidebar-reviews-tab")

    sidebarMenuTab.className = 'sidebar-tab'
    sidebarImagesTab.className = 'sidebar-tab'
    sidebarReviewsTab.className = 'sidebar-tab'

    sidebarMenuTab.style.scale = 1.0
    sidebarImagesTab.style.scale = 1.0
    sidebarReviewsTab.style.scale = 1.0

    sidebarMenuTab.style.color = '#101010'
    sidebarImagesTab.style.color = '#101010'
    sidebarReviewsTab.style.color = '#101010'

    sidebarMenuTab.style.backgroundColor = '#e8e8e8'
    sidebarImagesTab.style.backgroundColor = '#e8e8e8'
    sidebarReviewsTab.style.backgroundColor = '#e8e8e8'

    let selectedTab = undefined

    // NOTE(Minh): Clear out sidebar content
    sidebarTabContent.innerHTML = ''

    if (tab == "menu") {
        selectedTab = sidebarMenuTab

        const contentDiv = document.createElement('div')
        contentDiv.className = 'menu-content-container'

        marker.menu.forEach(function(item) {
            const itemNameDiv = document.createElement('div')
            const itemPriceDiv = document.createElement('div')
            const itemDiv = document.createElement('div')

            itemNameDiv.className = 'menu-item-name'
            itemPriceDiv.className = 'menu-item-name'
            itemDiv.className = 'menu-item-container'

            itemNameDiv.textContent = item.name
            itemPriceDiv.textContent = item.price + ' VNĐ'

            itemDiv.appendChild(itemNameDiv)
            itemDiv.appendChild(itemPriceDiv)

            contentDiv.appendChild(itemDiv)
        })

        sidebarTabContent.appendChild(contentDiv)
    }
    else if (tab == "images") {
        selectedTab = sidebarImagesTab

        const contentDiv = document.createElement('div')
        contentDiv.className = 'image-content-container'

        marker.images.forEach(function(imageSrc) {
            const item = document.createElement('img')
            const itemDiv = document.createElement('div')

            item.className = 'image-item'
            itemDiv.className = 'image-item-container'

            item.draggable = 'false'
            item.src = imageSrc

            itemDiv.addEventListener('click', function(event) {
                const imageViewerScreen = document.getElementById('image-viewer-screen')
                const imageViewerImg = document.getElementById('image-viewer-img')

                imageViewerImg.src = imageSrc

                imageViewerScreen.style.visibility = 'visible';
                imageViewerScreen.style.opacity = '1.0';

                imageViewerScreen.addEventListener('click', function(event) {
                    imageViewerScreen.style.opacity = '0.0';

                    setTimeout(function() {
                        imageViewerScreen.style.visibility = 'hidden';
                    }, 200);
                })
            })

            itemDiv.appendChild(item)
            contentDiv.appendChild(itemDiv)
        })

        sidebarTabContent.appendChild(contentDiv)
    }
    else if (tab == "reviews") {
        selectedTab = sidebarReviewsTab

        const contentDiv = document.createElement('div')
        contentDiv.className = 'review-content-container'

        marker.reviews.forEach(function(review) {
            const itemName = document.createElement('div')
            const itemComment = document.createElement('div')
            const itemDiv = document.createElement('div')

            itemName.className = 'review-item-name'
            itemComment.className = 'review-item-comment'
            itemDiv.className = 'review-item-container'

            itemName.textContent = review.name
            itemComment.textContent = review.comment

            itemDiv.appendChild(itemName)
            itemDiv.appendChild(itemComment)

            contentDiv.appendChild(itemDiv)
        })

        sidebarTabContent.appendChild(contentDiv)
    }

    selectedTab.className = 'sidebar-tab-selected'
    selectedTab.style.scale = '1.15'
    selectedTab.style.color = '#f0f0f0'
    selectedTab.style.backgroundColor = '#a0b8c0'
}

currentMarker = undefined

function doMarkerClick(marker) {
    if (!sidebarOpened) {
        sidebar.style.left = '1.25%'
        sidebarOpened = true
    }

    const sidebarName = document.getElementById("sidebar-name")
    sidebarName.textContent = marker.tooltipText

    const sidebarDist = document.getElementById("sidebar-dist")
    sidebarDist.textContent = '~ ' + marker.dormDistanceMeters + 'm'

    const sidebarImg = document.getElementById("sidebar-img")
    sidebarImg.src = marker.thumbnailSrc

    currentMarker = marker

    changeSidebarTabContent(currentSidebarTab, currentMarker)

    mapAreaRect = mapArea.getBoundingClientRect()

    element = document.getElementById("marker-element-" + marker.tooltipText)

    elementRect = element.getBoundingClientRect()
    elementCenterX = elementRect.left + 0.5*elementRect.width
    elementCenterY = elementRect.top + 0.5*elementRect.height

    centerX = mapAreaRect.left + 0.5*mapAreaRect.width
    centerY = mapAreaRect.top + 0.5*mapAreaRect.height

    mapTargetOffsetX += centerX - elementCenterX
    mapTargetOffsetY += centerY - elementCenterY

    requestAnimationFrame(updateAnimations)
}

markers.forEach(function(marker) {
    const element = document.createElement('img')
    const container = document.createElement('div')

    container.className = 'marker-container'
    container.appendChild(element)

    element.className = 'marker-img'
    element.draggable = false
    element.id = "marker-element-" + marker.tooltipText
    element.src = 'res/marker.svg'

    mapContainer.appendChild(container)

    container.style.left = marker.left
    container.style.bottom = marker.bottom

    element.addEventListener("mouseenter", function(event) {
        tooltip.textContent = '';

        const svgContainer = document.createElement('img')
        svgContainer.className = 'tooltip-symbol';
        svgContainer.draggable = false
        svgContainer.src = 'res/food.svg';

        const textContainer = document.createElement('div')
        textContainer.textContent = marker.tooltipText;

        tooltip.appendChild(svgContainer)
        tooltip.appendChild(textContainer)

        tooltip.style.opacity = '1.0';

        requestAnimationFrame(updateAnimations)
    })

    element.addEventListener("mouseleave", function(event) {
        tooltip.style.opacity = '0.0';
    })

    element.addEventListener("click", function(event) {
        doMarkerClick(marker)
    })
})

sidebarClose.addEventListener('click', function(event) {
    if (sidebarOpened) {
        sidebar.style.left = '-50%'
    }

    sidebarOpened = false
})

const sidebarMenuTab = document.getElementById("sidebar-menu-tab")
const sidebarImagesTab = document.getElementById("sidebar-images-tab")
const sidebarReviewsTab = document.getElementById("sidebar-reviews-tab")

sidebarMenuTab.addEventListener('click', function(event) {
    currentSidebarTab = "menu"
    changeSidebarTabContent(currentSidebarTab, currentMarker)
})

sidebarImagesTab.addEventListener('click', function(event) {
    currentSidebarTab = "images"
    changeSidebarTabContent(currentSidebarTab, currentMarker)
})

sidebarReviewsTab.addEventListener('click', function(event) {
    currentSidebarTab = "reviews"
    changeSidebarTabContent(currentSidebarTab, currentMarker)
})

///////////////////////////////////////////////////////////
// NOTE(Minh): Per-frame animation update
///////////////////////////////////////////////////////////

let mouseX = 0
let mouseY = 0

document.addEventListener('mousemove', function(event) {
    mouseX = event.clientX
    mouseY = event.clientY
})

let start;

function updateAnimations(timestamp) {
    if (start == undefined) {
        start = timestamp
    }

    let shouldRequestMoreFrames = false

    const timestep = Math.min(0.001 * (timestamp - start), 1/60.0)
    start = timestamp

    // ==========================================
    // NOTE(Minh): Map related
    // ==========================================
    {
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
    }

    // ==========================================
    // NOTE(Minh): Tooltip
    // ==========================================
    {
        tooltipRect = tooltip.getBoundingClientRect()

        const mapScreenCenterX = initialScreenCenterX + mapOffsetX
        const mapScreenCenterY = initialScreenCenterY + mapOffsetY

        const mouseRelativeX = mouseX - mapScreenCenterX
        const mouseRelativeY = mouseY - mapScreenCenterY

        const mouseLocalX = mouseRelativeX / mapScale + mapScreenCenterX
        const mouseLocalY = mouseRelativeY / mapScale + mapScreenCenterY

        tooltipTargetX = (mouseLocalX - mapOffsetX - 0.5  * tooltipRect.width / mapScale)
        tooltipTargetY = (mouseLocalY - mapOffsetY - 1.75 * tooltipRect.height / mapScale)

        const offsetLerpPercent = 1 - Math.pow(Math.pow(0.5, timestep), 10.0)
        const deltaX = (tooltipTargetX - tooltipX) * offsetLerpPercent
        const deltaY = (tooltipTargetY - tooltipY) * offsetLerpPercent

        tooltipX += deltaX
        tooltipY += deltaY

        shouldRequestMoreFrames |= (Math.abs(deltaX) > 0.0001)
        shouldRequestMoreFrames |= (Math.abs(deltaY) > 0.0001)

        const transformString =
            'translate3d(' +
                (tooltipX) + 'px,' +
                (tooltipY) + 'px,' +
                '0px' +
            ')';

        tooltip.style["transform"] = transformString
    }

    if (shouldRequestMoreFrames) {
        requestAnimationFrame(updateAnimations)
    }
}

requestAnimationFrame(updateAnimations)

///////////////////////////////////////////////////////////
// NOTE(Minh): Search bar
///////////////////////////////////////////////////////////

function searchBarUpdate() {
    let inputString = searchBarInput.value

    // NOTE(Minh): Reference:
    // https://stackoverflow.com/questions/286921/efficiently-replace-all-accented-characters-in-a-string

    // NOTE(Minh): Remove all accent marks

    inputString = inputString.normalize('NFD').replace(/[\u0300-\u036f]/g, "")

    // NOTE(Minh): Convert everything to lowercase

    inputString = inputString.toLowerCase()

    // NOTE(Minh): Create array containing marker scores. The marker whose name
    // has the closest match with the inputString will be assigned a higher score
    // than the others.

    let markerScores = []

    markers.forEach(function(marker) {
        markerScores.push(0)
    })

    for (let index = 0; index < markers.length; index++) {
        let marker = markers[index];
        let name = marker.tooltipText; // NOTE(Minh): This is dumb

        // NOTE(Minh): Normalize marker name

        name = name.normalize('NFD').replace(/[\u0300-\u036f]/g, "")
        name = name.toLowerCase()

        // NOTE(Minh): Count number of characters matched

        let count = 0

        for (let charIndex = 0; charIndex < inputString.length; charIndex++) {
            if (charIndex >= name.length) {
                break;
            }

            if (name[charIndex] != inputString[charIndex]) {
                break;
            }

            count++;
        }

        // NOTE(Minh): Number of characters matched is score

        markerScores[index] = count
    }

    // NOTE(Minh): Build sorted list of markers based on score.
    // TODO(Minh): Better sorting algorithm?

    let sortedMarkerIndices = []

    for (let index = 0; index < markers.length; index++) {
        sortedMarkerIndices.push(index)
    }

    for (let indexA = 0; indexA < markers.length; indexA++) {
        for (let indexB = indexA + 1; indexB < markers.length; indexB++) {
            let actualIndexA = sortedMarkerIndices[indexA];
            let actualIndexB = sortedMarkerIndices[indexB];

            let scoreA = markerScores[actualIndexA];
            let scoreB = markerScores[actualIndexB];

            if (scoreA < scoreB) {
                sortedMarkerIndices[indexA] = actualIndexB;
                sortedMarkerIndices[indexB] = actualIndexA;
            }
        }
    }

    const container = document.getElementById('search-suggestion-container')
    container.innerHTML = ''

    for (let index = 0; index < markers.length; index++) {
        let actualIndex = sortedMarkerIndices[index];
        let score = markerScores[actualIndex];

        if (score == 0) {
            continue;
        }

        if (index == 5) { // NOTE(Minh): Only show top 5
            break;
        }

        const element = document.createElement('div');
        element.className = 'search-suggestion';
        element.textContent = markers[actualIndex].tooltipText;

        element.addEventListener('click', function() {
            doMarkerClick(markers[actualIndex])
        })

        container.appendChild(element)
    }
}

searchBarInput.addEventListener('keydown', function(event) {
    searchBarUpdate()
})

searchBarInput.addEventListener('keyup', function(event) {
    searchBarUpdate()
})

