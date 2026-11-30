import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";


import {
    getDatabase,
    ref,
    push,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

/* =====================================================
   FIREBASE CONFIGURATION
===================================================== */

const firebaseConfig = {
    apiKey: "AIzaSyBVdV7BKtw1lBexUBSM90l2gRmg2vNE7RY",
    authDomain: "apex-production-report-90e12.firebaseapp.com",
    databaseURL: "https://apex-production-report-90e12-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "apex-production-report-90e12",
    storageBucket: "apex-production-report-90e12.firebasestorage.app",
    messagingSenderId: "857344599590",
    appId: "1:857344599590:web:d002e55d68d896afe0e8e7"
};

const firebaseApp =
    initializeApp(firebaseConfig);

const database =
    getDatabase(firebaseApp);


/* =====================================================
   MACHINE STRUCTURE
===================================================== */

const machineData = {

    "Unit 1": {

        "Printing": [
            "Printing 1",
            "Printing 2"
        ],

        "Lamination": [
            "Lamination 1",
            "Lamination 2"
        ],

        "Slitting": [
            "Slitting 1",
            "Slitting 2",
            "Slitting 3",
            "Slitting 4"
        ],

        "Doctoring": [
            "Doctoring 1",
            "Doctoring 2"
        ],

        "Inspection": [
            "Inspection 1"
        ],

        "Extrusion Coating": [
            "Extrusion Coating 1"
        ]

    },


    "Unit 2": {

        "Printing": [
            "Printing 3",
            "Printing 4"
        ],

        "Lamination": [
            "Lamination 3",
            "Lamination 4",
            "Lamination 5"
        ],

        "ColdSeal": [
            "ColdSeal"
        ],

        "Slitting": [
            "Slitting 5",
            "Slitting 6",
            "Slitting 7"
        ],

        "Doctoring": [
            "Doctoring 3",
            "Doctoring 4",
            "Doctoring 5"
        ],

        "Inspection": [
            "Inspection 2"
        ],

        "Extrusion Coating": []

    }

};


/* =====================================================
   DOM ELEMENTS
===================================================== */

const reportDate =
    document.getElementById("reportDate");

const shift =
    document.getElementById("shift");

const unit =
    document.getElementById("unit");

const supervisor =
    document.getElementById("supervisor");

const process =
    document.getElementById("process");

const machine =
    document.getElementById("machine");

const machineForm =
    document.getElementById("machineForm");

const entries =
    document.getElementById("entries");

const saveMachineReport =
    document.getElementById("saveMachineReport");

const submitShiftReport =
    document.getElementById("submitShiftReport");


/* =====================================================
   PENDING WIP DOM ELEMENTS
===================================================== */

const wipJobNo =
    document.getElementById("wipJobNo");

const wipJobName =
    document.getElementById("wipJobName");

const wipStatus =
    document.getElementById("wipStatus");

const wipRollNo =
    document.getElementById("wipRollNo");

const wipWeight =
    document.getElementById("wipWeight");

const wipProductionDate =
    document.getElementById("wipProductionDate");

const wipRemarkOnLabel =
    document.getElementById("wipRemarkOnLabel");

const wipResponsiblePerson =
    document.getElementById("wipResponsiblePerson");

const savePendingWIP =
    document.getElementById("savePendingWIP");

const pendingWIPMessage =
    document.getElementById("pendingWIPMessage");


/* =====================================================
   LOCAL DRAFT STORAGE
===================================================== */

const DRAFT_STORAGE_KEY =
    "apexProductionReport_currentDraft_v1";

let isRestoringDraft = false;


/* =====================================================
   CURRENT SHIFT ENTRIES & EDIT MODE
===================================================== */

let shiftEntries = [];
let editingIndex = -1;


/* =====================================================
   DEFAULT DATE
===================================================== */

function getTodayString() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

reportDate.value = getTodayString();


/* =====================================================
   PENDING WIP DEFAULT DATE
===================================================== */

if (wipProductionDate) {
    wipProductionDate.value = getTodayString();
}


/* =====================================================
   GET CURRENT DYNAMIC FORM DATA
===================================================== */

function getCurrentMachineFormData() {
    const data = {
        process: process.value || "",
        machine: machine.value || "",
        status: "",
        remarks: "",
        fields: {}
    };

    const statusElement = document.getElementById("machineStatus");

    if (statusElement) {
        data.status = statusElement.value || "";
    }

    const remarksElement = document.getElementById("remarks");

    if (remarksElement) {
        data.remarks = remarksElement.value || "";
    }

    const dynamicFields = machineForm.querySelectorAll("input, select, textarea");

    dynamicFields.forEach(function (element) {
        if (!element.id) return;

        if (element.id === "machineStatus" || element.id === "remarks") {
            return;
        }

        data.fields[element.id] = element.value;
    });

    return data;
}


/* =====================================================
   BUILD COMPLETE DRAFT OBJECT
===================================================== */

function getDraftData() {
    return {
        version: 1,
        savedAt: Date.now(),
        reportDate: reportDate.value || "",
        shift: shift.value || "",
        unit: unit.value || "",
        supervisor: supervisor.value || "",
        currentMachineForm: getCurrentMachineFormData(),
        shiftEntries: shiftEntries
    };
}


/* =====================================================
   SAVE DRAFT
===================================================== */

function saveDraft() {
    if (isRestoringDraft) return;

    try {
        const draft = getDraftData();

        localStorage.setItem(
            DRAFT_STORAGE_KEY,
            JSON.stringify(draft)
        );
    } catch (error) {
        console.error("Could not save production report draft:", error);
    }
}


/* =====================================================
   LOAD DRAFT FROM LOCAL STORAGE
===================================================== */

function loadDraft() {
    try {
        const saved = localStorage.getItem(DRAFT_STORAGE_KEY);

        if (!saved) return null;

        const draft = JSON.parse(saved);

        if (!draft || typeof draft !== "object") return null;

        return draft;

    } catch (error) {
        console.error("Could not load production report draft:", error);
        return null;
    }
}


/* =====================================================
   CLEAR DRAFT
===================================================== */

function clearDraft() {
    try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch (error) {
        console.error("Could not clear production report draft:", error);
    }
}


/* =====================================================
   POPULATE PROCESS OPTIONS
===================================================== */

function populateProcessOptions(selectedProcess = "") {
    process.innerHTML = '<option value="">Select Process</option>';

    if (!unit.value) return;

    const processes = machineData[unit.value];

    if (!processes) return;

    Object.keys(processes).forEach(function (processName) {
        const machines = processes[processName];

        if (machines.length > 0) {
            const option = document.createElement("option");

            option.value = processName;
            option.textContent = processName;

            process.appendChild(option);
        }
    });

    if (selectedProcess) {
        const exists = Array.from(process.options).some(
            option => option.value === selectedProcess
        );

        if (exists) {
            process.value = selectedProcess;
        }
    }
}


/* =====================================================
   POPULATE MACHINE OPTIONS
===================================================== */

function populateMachineOptions(selectedMachine = "") {
    machine.innerHTML = '<option value="">Select Machine</option>';

    if (!unit.value || !process.value) return;

    const machines = machineData[unit.value]?.[process.value] || [];

    machines.forEach(function (machineName) {
        const option = document.createElement("option");

        option.value = machineName;
        option.textContent = machineName;

        machine.appendChild(option);
    });

    if (selectedMachine) {
        const exists = Array.from(machine.options).some(
            option => option.value === selectedMachine
        );

        if (exists) {
            machine.value = selectedMachine;
        }
    }
}


/* =====================================================
   UNIT CHANGE
===================================================== */

unit.addEventListener("change", function () {
    process.innerHTML = '<option value="">Select Process</option>';

    machine.innerHTML = '<option value="">Select Machine</option>';

    machineForm.innerHTML =
        '<p class="empty-message">Select a process and machine to enter production data.</p>';

    if (!unit.value) {
        saveDraft();
        return;
    }

    populateProcessOptions();

    saveDraft();
});


/* =====================================================
   PROCESS CHANGE
===================================================== */

process.addEventListener("change", function () {
    machine.innerHTML = '<option value="">Select Machine</option>';

    machineForm.innerHTML =
        '<p class="empty-message">Select a machine to enter production data.</p>';

    if (!unit.value || !process.value) {
        saveDraft();
        return;
    }

    populateMachineOptions();

    saveDraft();
});


/* =====================================================
   MACHINE CHANGE
===================================================== */

machine.addEventListener("change", function () {
    createMachineForm();

    saveDraft();
});


/* =====================================================
   CREATE MACHINE FORM
===================================================== */

function createMachineForm() {
    machineForm.innerHTML = "";

    if (!machine.value) {
        machineForm.innerHTML =
            '<p class="empty-message">Select a machine to enter production data.</p>';

        return;
    }

    const wrapper = document.createElement("div");

    wrapper.className = "machine-entry-form";

    const statusGroup = document.createElement("div");

    statusGroup.className = "form-group";

    statusGroup.innerHTML = `
        <label>Machine Status</label>
        <select id="machineStatus">
            <option value="Production">Production</option>
            <option value="Idle">Idle</option>
            <option value="Maintenance">Maintenance</option>
        </select>
    `;

    wrapper.appendChild(statusGroup);

    const fieldsContainer = document.createElement("div");

    fieldsContainer.id = "processFields";

    wrapper.appendChild(fieldsContainer);

    const remarksGroup = document.createElement("div");

    remarksGroup.className = "form-group";

    remarksGroup.innerHTML = `
        <label>Remarks</label>
        <textarea id="remarks" rows="4" placeholder="Problems / observations / remarks"></textarea>
    `;

    wrapper.appendChild(remarksGroup);

    machineForm.appendChild(wrapper);

    renderProcessFields();

    document.getElementById("machineStatus").addEventListener("change", function () {
        saveDraft();

        renderProcessFields();

        saveDraft();
    });
}


/* =====================================================
   RENDER PROCESS FIELDS
===================================================== */

function renderProcessFields() {
    const container = document.getElementById("processFields");

    if (!container) return;

    container.innerHTML = "";

    const statusElement = document.getElementById("machineStatus");

    if (!statusElement) return;

    const status = statusElement.value;

    if (status === "Idle" || status === "Maintenance") {
        container.innerHTML =
            `<p class="status-message">${status} — no production measurement required.</p>`;

        return;
    }

    if (process.value === "Printing") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Total Printed Length (m)</label>
                    <input type="number" id="length" min="0" placeholder="Enter length">
                </div>
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Speed</label>
                    <input type="number" id="speed" min="0" placeholder="Enter speed">
                </div>
            </div>
            <div class="grid">
                <div class="form-group">
                    <label>Job No.</label>
                    <input type="text" id="jobNo" placeholder="Enter job no.">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
    else if (process.value === "Lamination") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Total Laminated Length (m)</label>
                    <input type="number" id="length" min="0" placeholder="Enter length">
                </div>
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Speed</label>
                    <input type="number" id="speed" min="0" placeholder="Enter speed">
                </div>
            </div>
            <div class="grid">
                <div class="form-group">
                    <label>Job No.</label>
                    <input type="text" id="jobNo" placeholder="Enter job no.">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
    else if (process.value === "ColdSeal") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Total ColdSeal Length (m)</label>
                    <input type="number" id="length" min="0" placeholder="Enter length">
                </div>
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Speed</label>
                    <input type="number" id="speed" min="0" placeholder="Enter speed">
                </div>
            </div>
            <div class="grid">
                <div class="form-group">
                    <label>Job No.</label>
                    <input type="text" id="jobNo" placeholder="Enter job no.">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
    else if (process.value === "Extrusion Coating") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Total Coated Length (m)</label>
                    <input type="number" id="length" min="0" placeholder="Enter length">
                </div>
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Speed</label>
                    <input type="number" id="speed" min="0" placeholder="Enter speed">
                </div>
            </div>
            <div class="grid">
                <div class="form-group">
                    <label>Job No.</label>
                    <input type="text" id="jobNo" placeholder="Enter job no.">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
    else if (process.value === "Slitting") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Total Slitted Length (m)</label>
                    <input type="number" id="length" min="0" placeholder="Enter length">
                </div>
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Speed</label>
                    <input type="number" id="speed" min="0" placeholder="Enter speed">
                </div>
                <div class="form-group">
                    <label>Reels (Nos)</label>
                    <input type="number" id="reels" min="0" step="1" placeholder="Enter Total Reels">
                </div>
                <div class="form-group">
                    <label>Hold-Reels (Nos)</label>
                    <input type="number" id="hold_reels" min="0" step="1" placeholder="Enter Hold Reels">
                </div>
            </div>
            <div class="grid">
                <div class="form-group">
                    <label>Job No.</label>
                    <input type="text" id="jobNo" placeholder="Enter job no.">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
    else if (process.value === "Doctoring") {
        container.innerHTML = `
            <div class="form-group">
                <label>Total Coils</label>
                <input type="number" id="totalCoils" min="0" placeholder="Example: 13">
            </div>
            <div class="form-group">
                <label>Coil Details</label>
                <textarea id="coilDetails" rows="6" placeholder="Example:\nMunch 38.5 gm - 5 C\nMunch 8.7 gm - 8 C"></textarea>
            </div>
        `;
    }
    else if (process.value === "Inspection") {
        container.innerHTML = `
            <div class="grid">
                <div class="form-group">
                    <label>Weight (kg)</label>
                    <input type="number" id="weight" min="0" step="0.01" placeholder="Enter weight">
                </div>
                <div class="form-group">
                    <label>Job Name</label>
                    <input type="text" id="jobName" placeholder="Enter job name">
                </div>
            </div>
        `;
    }
}


/* =====================================================
   RESTORE DYNAMIC MACHINE FORM
===================================================== */

function restoreCurrentMachineForm(currentForm) {
    if (!currentForm) return;

    if (!currentForm.process || !currentForm.machine) return;

    process.value = currentForm.process;

    populateMachineOptions(currentForm.machine);

    if (machine.value !== currentForm.machine) return;

    createMachineForm();

    const statusElement = document.getElementById("machineStatus");

    if (statusElement && currentForm.status) {
        statusElement.value = currentForm.status;

        renderProcessFields();
    }

    if (currentForm.fields) {
        Object.keys(currentForm.fields).forEach(function (fieldId) {
            const element = document.getElementById(fieldId);

            if (element) {
                element.value = currentForm.fields[fieldId];
            }
        });
    }

    const remarksElement = document.getElementById("remarks");

    if (remarksElement) {
        remarksElement.value = currentForm.remarks || "";
    }
}


/* =====================================================
   RESTORE COMPLETE DRAFT
===================================================== */

function restoreDraft() {
    const draft = loadDraft();

    if (!draft) return false;

    const hasData = Boolean(
        draft.reportDate ||
        draft.shift ||
        draft.unit ||
        draft.supervisor ||
        draft.currentMachineForm?.process ||
        draft.shiftEntries?.length
    );

    if (!hasData) return false;

    isRestoringDraft = true;

    try {
        if (draft.reportDate) {
            reportDate.value = draft.reportDate;
        }

        if (draft.shift) {
            shift.value = draft.shift;
        }

        if (draft.supervisor !== undefined) {
            supervisor.value = draft.supervisor;
        }

        if (draft.unit) {
            unit.value = draft.unit;

            populateProcessOptions();
        }

        if (Array.isArray(draft.shiftEntries)) {
            shiftEntries = draft.shiftEntries;
        } else {
            shiftEntries = [];
        }

        displayEntries();

        if (
            draft.currentMachineForm &&
            draft.currentMachineForm.process &&
            draft.currentMachineForm.machine
        ) {
            restoreCurrentMachineForm(draft.currentMachineForm);
        } else {
            machine.innerHTML = '<option value="">Select Machine</option>';

            machineForm.innerHTML =
                '<p class="empty-message">Select a process and machine to enter production data.</p>';
        }

    } finally {
        isRestoringDraft = false;
    }

    return true;
}


/* =====================================================
   ADD MACHINE TO CURRENT SHIFT
===================================================== */

saveMachineReport.addEventListener("click", function () {
    if (!unit.value) {
        alert("Please select Unit.");
        return;
    }

    if (!process.value) {
        alert("Please select Process.");
        return;
    }

    if (!machine.value) {
        alert("Please select Machine.");
        return;
    }

    const statusElement = document.getElementById("machineStatus");

    if (!statusElement) {
        alert("Please select machine status.");
        return;
    }

    const status = statusElement.value;

    const entry = {
        unit: unit.value,
        process: process.value,
        machine: machine.value,
        status: status
    };

    if (
        process.value === "Printing" ||
        process.value === "Lamination" ||
        process.value === "ColdSeal" ||
        process.value === "Slitting" ||
        process.value === "Extrusion Coating"
    ) {
        entry.length = getValue("length");
        entry.weight = getValue("weight");
        entry.speed = getValue("speed");
        entry.reels = getValue("reels");
        entry.hold_reels = getValue("hold_reels");
        entry.jobNo = getValue("jobNo");
        entry.jobName = getValue("jobName");
    }

    if (process.value === "Doctoring") {
        entry.totalCoils = getValue("totalCoils");
        entry.coilDetails = getValue("coilDetails");
    }

    if (process.value === "Inspection") {
        entry.weight = getValue("weight");
        entry.jobName = getValue("jobName");
    }

    entry.remarks = getValue("remarks");

    if (editingIndex === -1) {
        shiftEntries.push(entry);
    } else {
        shiftEntries[editingIndex] = entry;

        editingIndex = -1;

        saveMachineReport.textContent = "+ Add Machine";
    }

    displayEntries();

    saveDraft();

    machine.value = "";

    machineForm.innerHTML =
        '<p class="empty-message">Machine added. Select another machine if required.</p>';

    saveDraft();
});


/* =====================================================
   GET INPUT VALUE
===================================================== */

function getValue(id) {
    const element = document.getElementById(id);

    if (!element) return "";

    return element.value.trim();
}


/* =====================================================
   DISPLAY CURRENT ENTRIES
===================================================== */

function displayEntries() {
    entries.innerHTML = "";

    if (shiftEntries.length === 0) {
        entries.innerHTML =
            '<p class="empty-message">No machines added yet.</p>';

        return;
    }

    shiftEntries.forEach(function (item, index) {
        const card = document.createElement("div");

        card.className = "entry-card";

        let details = "";

        if (item.length) {
            details += `<span>Length: ${formatText(String(item.length))} m</span>`;
        }

        if (item.weight) {
            details += `<span>Weight: ${formatText(String(item.weight))} kg</span>`;
        }

        if (item.speed) {
            details += `<span>Speed: ${formatText(String(item.speed))}</span>`;
        }

        if (item.reels) {
            details += `<span>Reels: ${formatText(String(item.reels))} Nos</span>`;
        }

        if (item.hold_reels) {
            details += `<span>Hold Reels: ${formatText(String(item.hold_reels))} Nos</span>`;
        }

        if (item.jobNo) {
            details += `<span>Job No.: ${formatText(String(item.jobNo))}</span>`;
        }

        if (item.totalCoils) {
            details += `<span>Total Coils: ${formatText(String(item.totalCoils))} C</span>`;
        }

        if (item.coilDetails) {
            details += `<span>Coil Details:<br>${formatText(String(item.coilDetails))}</span>`;
        }

        const displayJobName = item.jobName || item.product || "";
        if (displayJobName) {
            details += `<span>Job Name: ${formatText(String(displayJobName))}</span>`;
        }

        if (item.remarks) {
            details += `<span>Remarks: ${formatText(String(item.remarks))}</span>`;
        }

        card.innerHTML = `
            <div class="entry-header">
                <strong>${formatText(String(item.machine || ""))}</strong>
                <div style="display: flex; gap: 8px;">
                    <button type="button" class="edit-button" data-index="${index}">✏️</button>
                    <button type="button" class="delete-button" data-index="${index}">❌</button>
                </div>
            </div>
            <div class="entry-details">
                <span>Process: ${formatText(String(item.process || ""))}</span>
                <span>Status: ${formatText(String(item.status || ""))}</span>
                ${details}
            </div>
        `;

        entries.appendChild(card);
    });

    document.querySelectorAll(".edit-button").forEach(function (button) {
        button.addEventListener("click", function () {
            const index = Number(button.dataset.index);

            editEntry(index);
        });
    });

    document.querySelectorAll(".delete-button").forEach(function (button) {
        button.addEventListener("click", function () {
            const index = Number(button.dataset.index);

            shiftEntries.splice(index, 1);

            displayEntries();

            saveDraft();
        });
    });
}


/* =====================================================
   EDIT ENTRY
===================================================== */

function editEntry(index) {
    const item = shiftEntries[index];

    if (!item) return;

    editingIndex = index;

    saveMachineReport.textContent = "✓ Update Machine";

    unit.value = item.unit;

    const processes = machineData[unit.value];

    process.innerHTML = '<option value="">Select Process</option>';

    Object.keys(processes).forEach(function (processName) {
        const machines = processes[processName];

        if (machines.length > 0) {
            const option = document.createElement("option");

            option.value = processName;
            option.textContent = processName;

            process.appendChild(option);
        }
    });

    process.value = item.process;

    const machinesForProcess =
        machineData[unit.value][item.process] || [];

    machine.innerHTML = '<option value="">Select Machine</option>';

    machinesForProcess.forEach(function (machineName) {
        const option = document.createElement("option");

        option.value = machineName;
        option.textContent = machineName;

        machine.appendChild(option);
    });

    machine.value = item.machine;

    createMachineForm();

    setTimeout(function () {
        const statusSelect = document.getElementById("machineStatus");

        if (statusSelect) {
            statusSelect.value = item.status;

            renderProcessFields();
        }

        setTimeout(function () {
            if (item.length) {
                const lengthInput = document.getElementById("length");

                if (lengthInput) lengthInput.value = item.length;
            }

            if (item.weight) {
                const weightInput = document.getElementById("weight");

                if (weightInput) weightInput.value = item.weight;
            }

            if (item.speed) {
                const speedInput = document.getElementById("speed");

                if (speedInput) speedInput.value = item.speed;
            }

            if (item.reels) {
                const reelsInput = document.getElementById("reels");

                if (reelsInput) reelsInput.value = item.reels;
            }

            if (item.hold_reels) {
                const hold_reelsInput = document.getElementById("hold_reels");

                if (hold_reelsInput) {
                    hold_reelsInput.value = item.hold_reels;
                }
            }

            if (item.jobNo) {
                const jobNoInput = document.getElementById("jobNo");

                if (jobNoInput) jobNoInput.value = item.jobNo;
            }

            if (item.totalCoils) {
                const totalCoilsInput = document.getElementById("totalCoils");

                if (totalCoilsInput) {
                    totalCoilsInput.value = item.totalCoils;
                }
            }

            if (item.coilDetails) {
                const coilDetailsInput = document.getElementById("coilDetails");

                if (coilDetailsInput) {
                    coilDetailsInput.value = item.coilDetails;
                }
            }

            const existingJobName = item.jobName || item.product;
            if (existingJobName) {
                const jobNameInput = document.getElementById("jobName");

                if (jobNameInput) {
                    jobNameInput.value = existingJobName;
                }
            }

            if (item.remarks) {
                const remarksInput = document.getElementById("remarks");

                if (remarksInput) {
                    remarksInput.value = item.remarks;
                }
            }

        }, 50);

    }, 100);

    machineForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


/* =====================================================
   FORMAT TEXT
===================================================== */

function formatText(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>");
}


/* =====================================================
   AUTOMATIC FIELD SAVE
===================================================== */

document.addEventListener("input", function (event) {
    if (isRestoringDraft) return;

    const target = event.target;

    if (
        target.matches(
            "#reportDate, #shift, #unit, #supervisor, #process, #machine, #machineForm input, #machineForm select, #machineForm textarea"
        )
    ) {
        saveDraft();
    }
});


document.addEventListener("change", function (event) {
    if (isRestoringDraft) return;

    const target = event.target;

    if (
        target.matches(
            "#reportDate, #shift, #unit, #supervisor, #process, #machine, #machineForm input, #machineForm select, #machineForm textarea"
        )
    ) {
        setTimeout(function () {
            saveDraft();
        }, 0);
    }
});


/* =====================================================
   PAGE VISIBILITY PROTECTION
===================================================== */

document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") {
        saveDraft();
    }
});


/* =====================================================
   PAGE HIDE PROTECTION
===================================================== */

window.addEventListener("pagehide", function () {
    saveDraft();
});


/* =====================================================
   BEFORE UNLOAD PROTECTION
===================================================== */

window.addEventListener("beforeunload", function () {
    saveDraft();
});


/* =====================================================
   SUBMIT COMPLETE SHIFT REPORT
===================================================== */

submitShiftReport.addEventListener("click", async function () {
    if (!reportDate.value) {
        alert("Please select Production Date.");
        return;
    }

    if (!shift.value) {
        alert("Please select Shift.");
        return;
    }

    if (!unit.value) {
        alert("Please select Unit.");
        return;
    }

    if (!supervisor.value.trim()) {
        alert("Please enter Supervisor Name.");
        return;
    }

    if (shiftEntries.length === 0) {
        alert("Please add at least one machine report.");
        return;
    }

    const completeReport = {
        productionDate: reportDate.value,
        shift: shift.value,
        unit: unit.value,
        supervisor: supervisor.value.trim(),
        machines: shiftEntries,
        entryTimestamp: serverTimestamp()
    };

    submitShiftReport.disabled = true;

    submitShiftReport.textContent = "Submitting...";

    try {
        saveDraft();

        const reportsRef = ref(database, "productionReports");

        await push(reportsRef, completeReport);

        alert("Shift report submitted successfully!");

        clearDraft();

        shiftEntries = [];

        displayEntries();

        machineForm.innerHTML =
            '<p class="empty-message">Shift report submitted. You can start a new report.</p>';

        machine.innerHTML = '<option value="">Select Machine</option>';

        process.innerHTML = '<option value="">Select Process</option>';

    }
    catch (error) {
        console.error("Firebase save error:", error);

        saveDraft();

        alert(
            "Could not submit report. Please check your internet connection. Your entered data has been saved and will remain available."
        );

    }
    finally {
        submitShiftReport.disabled = false;

        submitShiftReport.textContent = "Submit Shift Report";
    }
});


/* =====================================================
   SAVE PENDING WIP ROLL
===================================================== */

if (
    savePendingWIP &&
    wipJobNo &&
    wipJobName &&
    wipStatus &&
    wipRollNo &&
    wipWeight &&
    wipProductionDate &&
    wipRemarkOnLabel &&
    wipResponsiblePerson
) {

    savePendingWIP.addEventListener("click", async function () {

        // Prevent duplicate submissions.
        if (savePendingWIP.disabled) return;

        const jobNo = wipJobNo.value.trim();
        const jobName = wipJobName.value.trim();
        const status = wipStatus.value;
        const rollNo = wipRollNo.value.trim();
        const weightValue = wipWeight.value;
        const productionDate = wipProductionDate.value;
        const remarkOnLabel = wipRemarkOnLabel.value.trim();
        const responsiblePerson = wipResponsiblePerson.value.trim();

        /* ---------------------------------------------
           VALIDATION
        --------------------------------------------- */

        if (!jobNo) {
            alert("Please enter Job No.");
            wipJobNo.focus();
            return;
        }

        if (!jobName) {
            alert("Please enter Job Name.");
            wipJobName.focus();
            return;
        }

        if (!status) {
            alert("Please select Status.");
            wipStatus.focus();
            return;
        }

        if (!rollNo) {
            alert("Please enter Roll No.");
            wipRollNo.focus();
            return;
        }

        if (
            weightValue === "" ||
            !Number.isFinite(Number(weightValue)) ||
            Number(weightValue) < 0
        ) {
            alert("Please enter a valid Weight in kg.");
            wipWeight.focus();
            return;
        }

        if (!productionDate) {
            alert("Please select Production Date.");
            wipProductionDate.focus();
            return;
        }

        /* ---------------------------------------------
           PREPARE WIP RECORD
        --------------------------------------------- */

        const pendingWIPRecord = {
            jobNo: jobNo,
            jobName: jobName,
            status: status,
            rollNo: rollNo,
            weight: Number(weightValue),
            productionDate: productionDate,
            remarkOnLabel: remarkOnLabel,
            responsiblePerson: responsiblePerson,
            entryTimestamp: serverTimestamp()
        };

        /* ---------------------------------------------
           SAVE TO SEPARATE FIREBASE PATH
        --------------------------------------------- */

        savePendingWIP.disabled = true;

        savePendingWIP.textContent = "Saving WIP Roll...";

        if (pendingWIPMessage) {
            pendingWIPMessage.textContent = "";
            pendingWIPMessage.className = "";
        }

        try {
            const pendingWIPRef = ref(database, "pendingWIP");

            await push(pendingWIPRef, pendingWIPRecord);

            if (pendingWIPMessage) {
                pendingWIPMessage.textContent =
                    "Pending WIP roll added successfully.";

                pendingWIPMessage.className = "status-message";
            }

            alert("Pending WIP roll added successfully!");

            /* -----------------------------------------
               CLEAR ONLY THE WIP FORM
            ----------------------------------------- */

            wipJobNo.value = "";
            wipJobName.value = "";
            wipStatus.value = "";
            wipRollNo.value = "";
            wipWeight.value = "";
            wipProductionDate.value = getTodayString();
            wipRemarkOnLabel.value = "";
            wipResponsiblePerson.value = "";

            wipJobNo.focus();

        }
        catch (error) {
            console.error("Pending WIP Firebase save error:", error);

            if (pendingWIPMessage) {
                pendingWIPMessage.textContent =
                    "Could not save the WIP roll. Please check your internet connection and try again.";

                pendingWIPMessage.className = "error-message";
            }

            alert(
                "Could not save the Pending WIP roll. Please check your internet connection and try again."
            );

        }
        finally {
            savePendingWIP.disabled = false;

            savePendingWIP.textContent = "+ Add Pending WIP Roll";
        }

    });

}


/* =====================================================
   INITIALIZE APPLICATION
===================================================== */

function initializeApplication() {
    const draft = loadDraft();

    if (draft) {
        const restored = restoreDraft();

        if (restored) {
            console.log("Previous production report draft restored.");
            return;
        }
    }

    reportDate.value = getTodayString();

    machine.innerHTML = '<option value="">Select Machine</option>';

    process.innerHTML = '<option value="">Select Process</option>';

    machineForm.innerHTML =
        '<p class="empty-message">Select a process and machine to enter production data.</p>';

    entries.innerHTML =
        '<p class="empty-message">No machines added yet.</p>';
}


/* =========================================
   PENDING WIP FORM TOGGLE
========================================= */

const togglePendingWIP =
    document.getElementById("togglePendingWIP");

const closePendingWIP =
    document.getElementById("closePendingWIP");

const pendingWIPEntrySection =
    document.getElementById("pendingWIPEntrySection");

if (togglePendingWIP && pendingWIPEntrySection) {

    // Ensure the form starts hidden.
    pendingWIPEntrySection.hidden = true;

    togglePendingWIP.addEventListener("click", function () {

        pendingWIPEntrySection.hidden = false;

        togglePendingWIP.style.display = "none";

        pendingWIPEntrySection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    });

    if (closePendingWIP) {
        closePendingWIP.addEventListener("click", function () {

            pendingWIPEntrySection.hidden = true;

            togglePendingWIP.style.display = "";

        });
    }
}

/* =====================================================
   START APPLICATION
===================================================== */

initializeApplication();
