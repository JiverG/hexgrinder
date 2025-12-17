// =====================
// DUNGEON GENERATION & RENDERING
// =====================

// Dungeon name components
const DUNGEON_PREFIXES = [
    'Ancient', 'Forgotten', 'Cursed', 'Hidden', 'Lost', 'Abandoned',
    'Haunted', 'Sunken', 'Ruined', 'Dark', 'Shadow', 'Burning',
    'Frozen', 'Twisted', 'Broken', 'Sacred', 'Profane', 'Endless'
];

const DUNGEON_TYPES = [
    'Crypt', 'Tomb', 'Caverns', 'Mines', 'Temple', 'Fortress',
    'Catacombs', 'Lair', 'Dungeon', 'Vault', 'Sanctum', 'Prison',
    'Laboratory', 'Library', 'Shrine', 'Warren', 'Depths', 'Halls'
];

const DUNGEON_SUFFIXES = [
    'of Shadows', 'of the Damned', 'of Echoes', 'of Bones', 'of Whispers',
    'of the Lost', 'of Despair', 'of the Ancients', 'of Madness',
    'of the Deep', 'of Secrets', 'of the Forgotten', 'of Dread',
    'of the Void', 'of Silence', ''
];

// Room content types mapped to room description categories
const ROOM_CONTENTS = [
    { icon: '💀', type: 'crypt' },
    { icon: '🕯️', type: 'shrine' },
    { icon: '📦', type: 'storage' },
    { icon: '🕸️', type: 'lair' },
    { icon: '⚔️', type: 'storage' },
    { icon: '🗝️', type: 'medium' },
    { icon: '📜', type: 'medium' },
    { icon: '🧪', type: 'storage' },
    { icon: '🪤', type: 'trap' },
    { icon: '👁️', type: 'shrine' },
    { icon: '💎', type: 'storage' },
    { icon: '🦴', type: 'crypt' },
    { icon: '👻', type: 'crypt' },
    { icon: '🔥', type: 'medium' },
    { icon: '💧', type: 'natural' },
    { icon: '⛓️', type: 'lair' },
    { icon: '🪦', type: 'crypt' },
    { icon: '🗡️', type: 'large' }
];

// Encounter type icons
const ENCOUNTER_ICONS = {
    'empty': '✨',
    'hazard': '⚠️',
    'creature': '⚔️',
    'treasure': '💰',
    'puzzle': '🧩',
    'neutral': '👁️'
};

// =====================
// DUNGEON DATA TABLES
// =====================
let DUNGEON_ENCOUNTERS = {
    easy: [],
    medium: [],
    hard: []
};

let DUNGEON_ROOM_DESCRIPTIONS = {
    rooms: {},
    features: [],
    atmosphere: []
};

let dungeonEncountersLoaded = false;
let dungeonRoomDescriptionsLoaded = false;

// Track current dungeon for note modal
let currentDungeonRef = null;
let currentRoomNoteId = null;

// Load dungeon encounter tables from external JSON files
async function loadDungeonEncounters() {
    const difficulties = ['easy', 'medium', 'hard'];
    
    // Use WordPress plugin path if available, otherwise fall back to relative path
    const basePath = window.HEXGRINDER_ENCOUNTERS_PATH || 'encounters/';
    
    for (const difficulty of difficulties) {
        try {
            const response = await fetch(basePath + 'dungeon_' + difficulty + '.json');
            if (response.ok) {
                const data = await response.json();
                DUNGEON_ENCOUNTERS[difficulty] = data.encounters || [];
                console.log('Loaded ' + DUNGEON_ENCOUNTERS[difficulty].length + ' ' + difficulty + ' dungeon encounters');
            } else {
                console.warn('Could not load dungeon_' + difficulty + '.json: HTTP ' + response.status);
            }
        } catch (error) {
            console.warn('Could not load dungeon_' + difficulty + '.json:', error);
        }
    }
    
    dungeonEncountersLoaded = true;
}

// Load room descriptions from JSON file
async function loadRoomDescriptions() {
    // Use WordPress plugin path if available, otherwise fall back to relative path
    const basePath = window.HEXGRINDER_ENCOUNTERS_PATH || 'encounters/';
    
    try {
        const response = await fetch(basePath + 'dungeon_rooms.json');
        if (response.ok) {
            const data = await response.json();
            DUNGEON_ROOM_DESCRIPTIONS.rooms = data.rooms || {};
            DUNGEON_ROOM_DESCRIPTIONS.features = data.features || [];
            DUNGEON_ROOM_DESCRIPTIONS.atmosphere = data.atmosphere || [];
            console.log('Loaded dungeon room descriptions');
            dungeonRoomDescriptionsLoaded = true;
        } else {
            console.warn('Could not load dungeon_rooms.json: HTTP ' + response.status);
        }
    } catch (error) {
        console.warn('Could not load dungeon_rooms.json:', error);
    }
}

// Generate a random room description
function generateRoomDescription(roomType, isEntrance) {
    if (isEntrance) {
        roomType = 'entrance';
    }
    
    let description = '';
    
    // Get room type description
    const roomDescriptions = DUNGEON_ROOM_DESCRIPTIONS.rooms[roomType] || DUNGEON_ROOM_DESCRIPTIONS.rooms['medium'] || [];
    if (roomDescriptions.length > 0) {
        description = roomDescriptions[Math.floor(Math.random() * roomDescriptions.length)];
    } else {
        description = 'A stone chamber stretches before you.';
    }
    
    // Add a feature (50% chance for non-entrance rooms)
    if (!isEntrance && Math.random() < 0.5 && DUNGEON_ROOM_DESCRIPTIONS.features.length > 0) {
        const feature = DUNGEON_ROOM_DESCRIPTIONS.features[Math.floor(Math.random() * DUNGEON_ROOM_DESCRIPTIONS.features.length)];
        description += ' ' + feature;
    }
    
    // Add atmosphere (30% chance)
    if (Math.random() < 0.3 && DUNGEON_ROOM_DESCRIPTIONS.atmosphere.length > 0) {
        const atmosphere = DUNGEON_ROOM_DESCRIPTIONS.atmosphere[Math.floor(Math.random() * DUNGEON_ROOM_DESCRIPTIONS.atmosphere.length)];
        description += ' ' + atmosphere;
    }
    
    return description;
}

// Determine difficulty based on room position
function getRoomDifficulty(roomId, totalRooms) {
    if (roomId === 0) return 'entrance';
    const depthRatio = roomId / totalRooms;
    if (depthRatio < 0.33) return 'easy';
    if (depthRatio < 0.66) return 'medium';
    return 'hard';
}

// Get a random encounter based on room depth/difficulty
function getDungeonEncounter(roomId, totalRooms) {
    const difficulty = getRoomDifficulty(roomId, totalRooms);
    
    if (difficulty === 'entrance') {
        return null;
    }
    
    const encounters = DUNGEON_ENCOUNTERS[difficulty];
    
    if (!encounters || encounters.length === 0) {
        return {
            type: 'empty',
            text: 'The room appears to be empty.',
            difficulty: difficulty
        };
    }
    
    const encounter = encounters[Math.floor(Math.random() * encounters.length)];
    return {
        type: encounter.type || 'empty',
        text: encounter.text || 'An empty room.',
        difficulty: difficulty
    };
}

// Generate a random dungeon name
function generateDungeonName() {
    const prefix = DUNGEON_PREFIXES[Math.floor(Math.random() * DUNGEON_PREFIXES.length)];
    const type = DUNGEON_TYPES[Math.floor(Math.random() * DUNGEON_TYPES.length)];
    const suffix = DUNGEON_SUFFIXES[Math.floor(Math.random() * DUNGEON_SUFFIXES.length)];
    
    if (suffix) {
        return prefix + ' ' + type + ' ' + suffix;
    }
    return 'The ' + prefix + ' ' + type;
}

// Generate dungeon layout
function generateDungeon(hexQ, hexR) {
    const name = generateDungeonName();
    const roomCount = 5 + Math.floor(Math.random() * 8);
    
    const rooms = [];
    const corridors = [];
    
    const gridSize = 4;
    const roomSize = 60;
    const spacing = 80;
    const usedPositions = new Set();
    
    const entranceX = Math.floor(gridSize / 2);
    const entranceY = Math.floor(gridSize / 2);
    
    // Generate entrance room description
    const entranceDescription = generateRoomDescription('entrance', true);
    
    rooms.push({
        id: 0,
        gridX: entranceX,
        gridY: entranceY,
        x: entranceX * spacing,
        y: entranceY * spacing,
        width: roomSize,
        height: roomSize,
        explored: true,
        current: true,
        isEntrance: true,
        encounter: null,
        difficulty: 'entrance',
        description: entranceDescription,
        note: '--- Room Description ---\n' + entranceDescription + '\n\n--- Your Notes ---\n',
        content: { icon: '🚪', type: 'entrance' }
    });
    usedPositions.add(entranceX + ',' + entranceY);
    
    let attempts = 0;
    const maxAttempts = 100;
    
    while (rooms.length < roomCount && attempts < maxAttempts) {
        attempts++;
        
        const sourceRoom = rooms[Math.floor(Math.random() * rooms.length)];
        
        const directions = [
            { dx: 0, dy: -1 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 1, dy: 0 }
        ];
        const dir = directions[Math.floor(Math.random() * directions.length)];
        
        const newX = sourceRoom.gridX + dir.dx;
        const newY = sourceRoom.gridY + dir.dy;
        const posKey = newX + ',' + newY;
        
        if (newX >= 0 && newX < gridSize && newY >= 0 && newY < gridSize && !usedPositions.has(posKey)) {
            const content = ROOM_CONTENTS[Math.floor(Math.random() * ROOM_CONTENTS.length)];
            const roomId = rooms.length;
            const difficulty = getRoomDifficulty(roomId, roomCount);
            
            const newRoom = {
                id: roomId,
                gridX: newX,
                gridY: newY,
                x: newX * spacing,
                y: newY * spacing,
                width: roomSize,
                height: roomSize,
                explored: false,
                current: false,
                isEntrance: false,
                encounter: null,
                difficulty: difficulty,
                description: '', // Generated when explored
                note: '',
                content: content
            };
            
            rooms.push(newRoom);
            usedPositions.add(posKey);
            
            corridors.push({
                from: sourceRoom.id,
                to: newRoom.id,
                explored: sourceRoom.explored
            });
        }
    }
    
    return {
        name: name,
        hexQ: hexQ,
        hexR: hexR,
        rooms: rooms,
        corridors: corridors,
        currentRoom: 0,
        totalRooms: rooms.length
    };
}

// Build tooltip text for a room
function buildRoomTooltip(room) {
    let tooltip = 'Room ' + (room.id + 1);
    
    if (room.difficulty && room.difficulty !== 'entrance') {
        tooltip += ' (' + room.difficulty.charAt(0).toUpperCase() + room.difficulty.slice(1) + ')';
    } else if (room.isEntrance) {
        tooltip += ' (Entrance)';
    }
    
    if (room.description) {
        // Truncate long descriptions for tooltip
        let desc = room.description;
        if (desc.length > 100) {
            desc = desc.substring(0, 100) + '...';
        }
        tooltip += '\n' + desc;
    }
    
    if (room.encounter && room.encounter.text) {
        tooltip += '\n\nEncounter: ' + room.encounter.text;
    }
    
    return tooltip;
}

// Render dungeon to the dungeon map
function renderDungeon(dungeon) {
    const dungeonMapCard = document.getElementById('dungeonMapCard');
    const dungeonMap = document.getElementById('dungeonMap');
    const dungeonNameEl = document.getElementById('dungeonName');
    const dungeonCoordsEl = document.getElementById('dungeonCoords');
    
    if (!dungeon) {
        // Keep dungeon map card visible even when no dungeon exists
        if (dungeonMap) dungeonMap.innerHTML = '';
        if (dungeonNameEl) dungeonNameEl.textContent = 'No Dungeon';
        if (dungeonCoordsEl) dungeonCoordsEl.textContent = 'Explore to find dungeons';
        return;
    }

    // Store reference for notes
    currentDungeonRef = dungeon;
    if (dungeonNameEl) dungeonNameEl.textContent = dungeon.name;
    if (dungeonCoordsEl) dungeonCoordsEl.textContent = 'Hex (' + dungeon.hexQ + ', ' + dungeon.hexR + ')';
    
    if (!dungeonMap) return;
    dungeonMap.innerHTML = '';
    
    const mapWrapper = document.getElementById('dungeonMapWrapper');
    const wrapperWidth = (mapWrapper && mapWrapper.clientWidth) ? mapWrapper.clientWidth : 400;
    const wrapperHeight = (mapWrapper && mapWrapper.clientHeight) ? mapWrapper.clientHeight : 300;
    
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < dungeon.rooms.length; i++) {
        const room = dungeon.rooms[i];
        if (room.x < minX) minX = room.x;
        if (room.y < minY) minY = room.y;
        if (room.x + room.width > maxX) maxX = room.x + room.width;
        if (room.y + room.height > maxY) maxY = room.y + room.height;
    }
    
    const dungeonWidth = maxX - minX;
    const dungeonHeight = maxY - minY;
    const offsetX = (wrapperWidth - dungeonWidth) / 2 - minX;
    const offsetY = (wrapperHeight - dungeonHeight) / 2 - minY;
    
    // Render corridors
    for (let i = 0; i < dungeon.corridors.length; i++) {
        const corridor = dungeon.corridors[i];
        const fromRoom = dungeon.rooms[corridor.from];
        const toRoom = dungeon.rooms[corridor.to];
        
        const corridorEl = document.createElement('div');
        corridorEl.className = 'dungeon-corridor';
        if (corridor.explored) {
            corridorEl.className += ' explored';
        }
        
        const fromCenterX = fromRoom.x + fromRoom.width / 2 + offsetX;
        const fromCenterY = fromRoom.y + fromRoom.height / 2 + offsetY;
        const toCenterX = toRoom.x + toRoom.width / 2 + offsetX;
        const toCenterY = toRoom.y + toRoom.height / 2 + offsetY;
        
        if (fromRoom.gridX === toRoom.gridX) {
            corridorEl.className += ' vertical';
            corridorEl.style.left = (fromCenterX - 1.5) + 'px';
            corridorEl.style.top = Math.min(fromCenterY, toCenterY) + 'px';
            corridorEl.style.height = Math.abs(toCenterY - fromCenterY) + 'px';
        } else {
            corridorEl.className += ' horizontal';
            corridorEl.style.left = Math.min(fromCenterX, toCenterX) + 'px';
            corridorEl.style.top = (fromCenterY - 1.5) + 'px';
            corridorEl.style.width = Math.abs(toCenterX - fromCenterX) + 'px';
        }
        
        dungeonMap.appendChild(corridorEl);
    }
    
    // Render rooms
    for (let i = 0; i < dungeon.rooms.length; i++) {
        const room = dungeon.rooms[i];
        const roomEl = document.createElement('div');
        roomEl.className = 'dungeon-room';
        
        if (room.explored) {
            roomEl.className += ' explored';
            if (room.difficulty && room.difficulty !== 'entrance') {
                roomEl.className += ' difficulty-' + room.difficulty;
            }
        } else {
            roomEl.className += ' unexplored';
        }
        
        if (room.current) {
            roomEl.className += ' current';
            if (room.difficulty && room.difficulty !== 'entrance') {
                roomEl.className += ' current-' + room.difficulty;
            }
        }
        
        roomEl.style.position = 'absolute';
        roomEl.style.left = (room.x + offsetX) + 'px';
        roomEl.style.top = (room.y + offsetY) + 'px';
        roomEl.style.width = room.width + 'px';
        roomEl.style.height = room.height + 'px';
        
        // Build tooltip for all explored rooms including current
        if (room.explored) {
            roomEl.title = buildRoomTooltip(room);
        } else {
            roomEl.title = 'Unexplored room - click to explore';
        }
        
        // Build room content using DOM elements
        if (room.current) {
            // Pin icon
            const pinEl = document.createElement('span');
            pinEl.className = 'dungeon-room-pin';
            pinEl.textContent = '📍';
            roomEl.appendChild(pinEl);
            
            // Room icon
            const iconEl = document.createElement('span');
            iconEl.className = 'dungeon-room-icon';
            if (room.isEntrance) {
                iconEl.textContent = '🚪';
            } else if (room.content && room.content.icon) {
                iconEl.textContent = room.content.icon;
            }
            roomEl.appendChild(iconEl);
        } else if (room.explored) {
            const iconEl = document.createElement('span');
            iconEl.className = 'dungeon-room-icon';
            if (room.content && room.content.icon) {
                iconEl.textContent = room.content.icon;
            }
            roomEl.appendChild(iconEl);
        } else {
            const questionEl = document.createElement('span');
            questionEl.className = 'dungeon-room-icon';
            questionEl.textContent = '?';
            roomEl.appendChild(questionEl);
        }
        
        // Add note button for explored rooms
        if (room.explored) {
            const noteBtn = document.createElement('button');
            noteBtn.className = 'dungeon-room-note-btn';
            if (room.note && room.note.length > 0 && room.note.indexOf('--- Your Notes ---\n') < room.note.length - 19) {
                // Has custom notes beyond the template
                noteBtn.className += ' has-note';
            }
            noteBtn.textContent = '📝';
            noteBtn.title = 'Room Notes';
            noteBtn.onclick = function(e) {
                e.stopPropagation();
                openRoomNoteModal(dungeon, room.id);
            };
            roomEl.appendChild(noteBtn);
        }
        
        // Click handler
        (function(d, rid) {
            roomEl.addEventListener('click', function() {
                exploreDungeonRoom(d, rid);
            });
        })(dungeon, room.id);
        
        dungeonMap.appendChild(roomEl);
    }
}

// Explore a dungeon room
function exploreDungeonRoom(dungeon, roomId) {
    console.log('exploreDungeonRoom called:', roomId);
    const room = dungeon.rooms[roomId];
    
    if (!room) {
        console.log('Room not found');
        return;
    }
    
    // If already explored, just move to the room
    if (room.explored) {
        console.log('Room already explored, moving to it');
        for (let i = 0; i < dungeon.rooms.length; i++) {
            dungeon.rooms[i].current = false;
        }
        room.current = true;
        dungeon.currentRoom = roomId;
        renderDungeon(dungeon);
        return;
    }
    
    // Check if room is adjacent to an explored room
    let isAdjacent = false;
    for (let i = 0; i < dungeon.corridors.length; i++) {
        const c = dungeon.corridors[i];
        const fromRoom = dungeon.rooms[c.from];
        const toRoom = dungeon.rooms[c.to];
        if ((c.from === roomId && toRoom.explored) || (c.to === roomId && fromRoom.explored)) {
            isAdjacent = true;
            break;
        }
    }
    
    console.log('isAdjacent:', isAdjacent, 'roomId:', roomId);
    
    if (!isAdjacent && roomId !== 0) {
        console.log('Room not adjacent, returning');
        return;
    }
    
    console.log('Exploring room', roomId);

    // Mark current room as not current
    for (let i = 0; i < dungeon.rooms.length; i++) {
        dungeon.rooms[i].current = false;
    }

    // Explore and enter this room
    room.explored = true;
    room.current = true;
    dungeon.currentRoom = roomId;

    // Generate room description (use custom if available)
    if (!room.description || room.description === '') {
        if (room.customDescription) {
            room.description = room.customDescription;
            console.log('Using custom description:', room.description);
        } else {
            const roomType = room.content ? room.content.type : 'medium';
            room.description = generateRoomDescription(roomType, room.isEntrance);
            console.log('Generated description:', room.description);
        }
    }

    // Generate encounter (not for entrance)
    if (!room.isEntrance) {
        // Use custom encounter if available, otherwise generate random
        if (room.customEncounter && !room.encounter) {
            room.encounter = {
                type: 'custom',
                text: room.customEncounter,
                difficulty: room.difficulty || 'medium'
            };
            console.log('Using custom encounter:', room.encounter);
        } else if (!room.encounter) {
            room.encounter = getDungeonEncounter(roomId, dungeon.totalRooms);
            console.log('Generated encounter:', room.encounter);
        }

        if (room.encounter) {
            room.difficulty = room.encounter.difficulty;
        }

        // Set up room note with description and encounter
        room.note = '--- Room Description ---\n' + room.description + '\n\n';
        if (room.encounter) {
            room.note += '--- Encounter ---\n' + room.encounter.text + '\n\n';
        }
        room.note += '--- Your Notes ---\n';

        console.log('Calling showDungeonEncounter');
        showDungeonEncounter(room, dungeon.name);
    }
    
    // Mark corridors as explored
    for (let i = 0; i < dungeon.corridors.length; i++) {
        const corridor = dungeon.corridors[i];
        if (corridor.from === roomId || corridor.to === roomId) {
            const otherRoomId = corridor.from === roomId ? corridor.to : corridor.from;
            if (dungeon.rooms[otherRoomId].explored) {
                corridor.explored = true;
            }
        }
    }

    renderDungeon(dungeon);

    // Memory optimization: Auto-save dungeon changes to database
    if (typeof window.updateDungeonInDatabase === 'function' && window.currentDungeon) {
        window.updateDungeonInDatabase(window.currentDungeon).catch(err => {
            console.error('Failed to auto-save dungeon:', err);
        });
    }
}

// Show dungeon encounter modal
function showDungeonEncounter(room, dungeonName) {
    console.log('showDungeonEncounter called:', room, dungeonName);
    const encounter = room.encounter;
    if (!encounter) {
        console.log('No encounter, returning');
        return;
    }
    
    const modal = document.getElementById('dungeonEncounterModal');
    console.log('Modal element:', modal);
    const iconEl = document.getElementById('dungeonEncounterIcon');
    const titleEl = document.getElementById('dungeonEncounterTitle');
    const difficultyEl = document.getElementById('dungeonEncounterDifficulty');
    const roomEl = document.getElementById('dungeonEncounterRoom');
    const descriptionEl = document.getElementById('dungeonEncounterDescription');
    const textEl = document.getElementById('dungeonEncounterText');
    
    if (!modal) {
        console.log('Modal not found!');
        return;
    }
    
    if (iconEl) {
        iconEl.textContent = ENCOUNTER_ICONS[encounter.type] || '❓';
    }
    
    if (titleEl) {
        titleEl.textContent = dungeonName;
    }
    
    if (difficultyEl) {
        const diffText = encounter.difficulty.charAt(0).toUpperCase() + encounter.difficulty.slice(1);
        difficultyEl.textContent = diffText;
        difficultyEl.className = 'dungeon-encounter-difficulty ' + encounter.difficulty;
    }
    
    if (roomEl) {
        roomEl.textContent = 'Room ' + (room.id + 1);
    }
    
    // Show room description first
    if (descriptionEl) {
        descriptionEl.textContent = room.description || 'You enter the room...';
    }
    
    // Then show encounter text
    if (textEl) {
        textEl.textContent = encounter.text;
    }
    
    console.log('Adding active class to modal');
    modal.classList.add('active');
    console.log('Modal classList:', modal.classList);
}

// Close dungeon encounter modal
function closeDungeonEncounterModal() {
    const modal = document.getElementById('dungeonEncounterModal');
    if (modal) {
        modal.classList.remove('active');
    }
}

// =====================
// ROOM NOTES SYSTEM
// =====================

// Open room note modal
function openRoomNoteModal(dungeon, roomId) {
    console.log('openRoomNoteModal called:', dungeon.name, roomId);
    const room = dungeon.rooms[roomId];
    if (!room) {
        console.log('Room not found');
        return;
    }
    
    currentDungeonRef = dungeon;
    currentRoomNoteId = roomId;
    
    const modal = document.getElementById('roomNoteModal');
    console.log('Room note modal:', modal);
    const coordsEl = document.getElementById('roomNoteModalCoords');
    const textarea = document.getElementById('roomNoteTextarea');
    
    if (!modal) {
        console.log('Room note modal not found!');
        return;
    }
    
    if (coordsEl) {
        coordsEl.textContent = dungeon.name + ' - Room ' + (roomId + 1);
    }
    
    if (textarea) {
        textarea.value = room.note || '';
    }
    
    console.log('Adding active class to room note modal');
    modal.classList.add('active');
    
    if (textarea) {
        setTimeout(function() {
            textarea.focus();
            // Move cursor to end of "Your Notes" section
            const notesMarker = '--- Your Notes ---\n';
            const markerPos = textarea.value.indexOf(notesMarker);
            if (markerPos !== -1) {
                const cursorPos = markerPos + notesMarker.length;
                textarea.setSelectionRange(cursorPos, cursorPos);
            }
        }, 100);
    }
}

// Close room note modal
function closeRoomNoteModal() {
    const modal = document.getElementById('roomNoteModal');
    if (modal) {
        modal.classList.remove('active');
    }
    currentRoomNoteId = null;
}

// Save room note
function saveRoomNote() {
    if (currentRoomNoteId === null || !currentDungeonRef) return;

    const room = currentDungeonRef.rooms[currentRoomNoteId];
    if (!room) return;

    const textarea = document.getElementById('roomNoteTextarea');
    if (textarea) {
        room.note = textarea.value;
    }

    renderDungeon(currentDungeonRef);
    closeRoomNoteModal();

    // Memory optimization: Auto-save dungeon changes to database
    if (typeof window.updateDungeonInDatabase === 'function' && window.currentDungeon) {
        window.updateDungeonInDatabase(window.currentDungeon).catch(err => {
            console.error('Failed to auto-save dungeon:', err);
        });
    }
}

// Delete room note
function deleteRoomNote() {
    if (currentRoomNoteId === null || !currentDungeonRef) return;

    const room = currentDungeonRef.rooms[currentRoomNoteId];
    if (!room) return;

    // Reset to just the description template
    room.note = '--- Room Description ---\n' + (room.description || '') + '\n\n';
    if (room.encounter) {
        room.note += '--- Encounter ---\n' + room.encounter.text + '\n\n';
    }
    room.note += '--- Your Notes ---\n';

    renderDungeon(currentDungeonRef);
    closeRoomNoteModal();

    // Memory optimization: Auto-save dungeon changes to database
    if (typeof window.updateDungeonInDatabase === 'function' && window.currentDungeon) {
        window.updateDungeonInDatabase(window.currentDungeon).catch(err => {
            console.error('Failed to auto-save dungeon:', err);
        });
    }
}

// Initialize dungeon data on load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
        loadDungeonEncounters();
        loadRoomDescriptions();
    });
} else {
    loadDungeonEncounters();
    loadRoomDescriptions();
}

// =====================
// GLOBAL EXPORTS
// =====================
// Export functions to global scope for use by hexgrinder-app.js and inline onclick handlers
window.generateDungeon = generateDungeon;
window.renderDungeon = renderDungeon;
window.exploreDungeonRoom = exploreDungeonRoom;
window.showDungeonEncounter = showDungeonEncounter;
window.closeDungeonEncounterModal = closeDungeonEncounterModal;
window.openRoomNoteModal = openRoomNoteModal;
window.closeRoomNoteModal = closeRoomNoteModal;
window.saveRoomNote = saveRoomNote;
window.deleteRoomNote = deleteRoomNote;

// Also export enterDungeon and exitDungeon functions if they exist in hexgrinder-app.js
// These are stubs in case they need to be called from dungeon.js
if (typeof enterDungeon === 'undefined') {
    window.enterDungeon = function(hexQ, hexR) {
        console.log('enterDungeon called for hex:', hexQ, hexR);
        // This function should be implemented in hexgrinder-app.js
    };
}

if (typeof exitDungeon === 'undefined') {
    window.exitDungeon = function() {
        console.log('exitDungeon called');
        // Keep dungeon map card visible - just clear the content
        const dungeonMap = document.getElementById('dungeonMap');
        const dungeonNameEl = document.getElementById('dungeonName');
        const dungeonCoordsEl = document.getElementById('dungeonCoords');
        if (dungeonMap) dungeonMap.innerHTML = '';
        if (dungeonNameEl) dungeonNameEl.textContent = 'No Dungeon';
        if (dungeonCoordsEl) dungeonCoordsEl.textContent = 'Explore to find dungeons';
    };
}

console.log('Dungeon.js: Global exports completed');
