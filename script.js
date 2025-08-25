let currentMonth = new Date().getMonth(); // Mês atual
let currentYear = new Date().getFullYear(); // Ano atual
let currentTeam = ''; // Iniciar sem equipe selecionada
let annotations = {}; // Armazenar anotações
let currentAnnotationKey = ''; // Chave da anotação atual

// Definições de equipes
const teams = {
    A: {
        daySequence: ['A', 'C', 'D', 'B'],
        nightSequence: ['B', 'A', 'C', 'D']
    },
    B: {
        daySequence: ['B', 'D', 'A', 'C'],
        nightSequence: ['C', 'B', 'D', 'A']
    },
    C: {
        daySequence: ['C', 'A', 'B', 'D'],
        nightSequence: ['D', 'C', 'A', 'B']
    },
    D: {
        daySequence: ['D', 'B', 'C', 'A'],
        nightSequence: ['A', 'D', 'B', 'C']
    }
};

const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

function generateSchedule() {
    const scheduleBody = document.getElementById('schedule-body');
    scheduleBody.innerHTML = '';
    
    // Obter sequências da equipe atual
    const { daySequence, nightSequence } = teams[currentTeam] || { 
        daySequence: ['A', 'C', 'D', 'B'], 
        nightSequence: ['B', 'A', 'C', 'D'] 
    };
    
    // Dias da semana em português
    const weekDays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    
    // Data base: 25 de Agosto de 2025
    const baseDate = new Date(2025, 7, 25); // Agosto = 7 (0-indexed)
    
    // Calcular quantos dias tem o mês atual
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Data atual para destacar
    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
    const todayDay = today.getDate();
    
    // Gerar todos os dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(currentYear, currentMonth, day);
        const dayOfWeek = weekDays[currentDate.getDay()];
        
        // Calcular a diferença em dias desde a data base
        const daysDifference = Math.floor((currentDate - baseDate) / (1000 * 60 * 60 * 24));
        
        // Usar a diferença para calcular o índice na sequência (sempre positivo)
        const sequenceIndex = ((daysDifference % 4) + 4) % 4;
        
        const dayShift = daySequence[sequenceIndex];
        const nightShift = nightSequence[sequenceIndex];
        
        const row = document.createElement('div');
        const isToday = isCurrentMonth && day === todayDay;
        row.className = isToday ? 'row current-day' : 'row';
        
        // Chave única para anotação
        const annotationKey = `${currentYear}-${currentMonth}-${day}`;
        const annotation = annotations[annotationKey] || '';
        
        // Só destacar se uma equipe estiver selecionada
        const dayClass = currentTeam && dayShift === currentTeam ? 'shift-cell highlighted' : 'shift-cell';
        const nightClass = currentTeam && nightShift === currentTeam ? 'shift-cell highlighted' : 'shift-cell';
        
        row.innerHTML = `
            <div class="cell date-cell">${day}</div>
            <div class="cell day-cell">
                ${dayOfWeek}
                ${annotation ? `<span class="annotation-text">${annotation.substring(0, 10)}${annotation.length > 10 ? '...' : ''}</span>` : ''}
            </div>
            <div class="cell ${dayClass}">${dayShift}</div>
            <div class="cell ${nightClass}">${nightShift}</div>
        `;
        
        // Adicionar event listener para duplo clique
        row.addEventListener('dblclick', function() {
            openAnnotationModal(annotationKey, annotation);
        });
        
        scheduleBody.appendChild(row);
    }
}

function openAnnotationModal(key, currentAnnotation) {
    currentAnnotationKey = key;
    const modal = document.getElementById('annotation-modal');
    const input = document.getElementById('annotation-input');
    
    input.value = currentAnnotation;
    modal.style.display = 'block';
    input.focus();
}

function closeAnnotationModal() {
    const modal = document.getElementById('annotation-modal');
    modal.style.display = 'none';
    currentAnnotationKey = '';
}

function saveAnnotation() {
    const input = document.getElementById('annotation-input');
    const text = input.value.trim().toUpperCase();
    
    if (text) {
        annotations[currentAnnotationKey] = text;
    } else {
        delete annotations[currentAnnotationKey];
    }
    
    saveAnnotations();
    generateSchedule();
    closeAnnotationModal();
}

function saveAnnotations() {
    const data = {
        annotations: annotations,
        selectedTeam: currentTeam
    };
    localStorage.setItem('scheduleAnnotations', JSON.stringify(data));
}

function loadAnnotations() {
    const saved = localStorage.getItem('scheduleAnnotations');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            if (typeof data === 'object' && data.annotations) {
                // Novo formato com team e annotations
                annotations = data.annotations || {};
                if (data.selectedTeam && teams[data.selectedTeam]) {
                    currentTeam = data.selectedTeam;
                    document.getElementById('team-select').value = data.selectedTeam;
                }
            } else {
                // Formato antigo - apenas annotations
                annotations = data;
            }
        } catch (e) {
            annotations = {};
        }
    }
}

function updateTitle() {
    const title = document.getElementById('month-title');
    title.textContent = `${monthNames[currentMonth]} ${currentYear}`;
}

function openPdfModal() {
    const modal = document.getElementById('pdf-modal');
    const yearSelect = document.getElementById('pdf-year');
    const monthSelect = document.getElementById('pdf-month');
    
    // Set current values
    yearSelect.value = currentYear;
    monthSelect.value = 'completo'; // Default to complete
    
    modal.style.display = 'block';
}

function closePdfModal() {
    const modal = document.getElementById('pdf-modal');
    modal.style.display = 'none';
}

function generatePDF() {
    const year = parseInt(document.getElementById('pdf-year').value);
    const monthValue = document.getElementById('pdf-month').value;
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    
    // Verificar se é completo ou mês específico
    if (monthValue === 'completo') {
        generateCompletePDF(doc, year);
    } else {
        const month = parseInt(monthValue);
        generateMonthPDF(doc, year, month);
    }
}

function generateCompletePDF(doc, year) {
    const pageWidth = doc.internal.pageSize.width;
    const margin = 10;
    const cellWidth = (pageWidth - margin * 2) / 4;
    const cellHeight = 8;
    let currentY = 20;
    let isFirstPage = true;
    
    // Título geral
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text(`Escala Completa ${year}`, pageWidth / 2, currentY, { align: 'center' });
    currentY += 20;
    
    // Gerar cada mês
    for (let month = 0; month < 12; month++) {
        // Verificar se precisa de nova página (exceto primeira)
        if (!isFirstPage || currentY > 100) {
            doc.addPage();
            currentY = 20;
            isFirstPage = false;
        }
        
        // Título do mês
        doc.setFontSize(14);
        doc.setFont(undefined, 'bold');
        doc.text(monthNames[month], pageWidth / 2, currentY, { align: 'center' });
        currentY += 10;
        
        // Headers
        doc.setFontSize(9);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(0, 0, 0); // Reset to black
        const headers = ['Data', 'Dia da Semana', 'Dia', 'Noite'];
        headers.forEach((header, index) => {
            doc.text(header, margin + (index * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
        });
        
        // Linha horizontal
        doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);
        currentY += 6;
        
        // Gerar dados do mês
        currentY = generateMonthData(doc, year, month, currentY, margin, cellWidth, cellHeight);
        currentY += 10; // Espaço entre meses
    }
    
    // Rodapé na última página
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0); // Reset to black
    doc.text('Criado por Sd PM Botelho', pageWidth / 2, 290, { align: 'center' });
    
    // Download
    doc.save(`Escala_Completa_${year}.pdf`);
}

function generateMonthPDF(doc, year, month) {
    const pageWidth = doc.internal.pageSize.width;
    const margin = 10;
    const cellWidth = (pageWidth - margin * 2) / 4;
    const cellHeight = 8;
    let currentY = 20;
    
    // Título
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0); // Reset to black
    doc.text(`${monthNames[month]} ${year}`, pageWidth / 2, currentY, { align: 'center' });
    currentY += 15;
    
    // Headers
    doc.setFontSize(10);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0); // Reset to black
    const headers = ['Data', 'Dia da Semana', 'Dia', 'Noite'];
    headers.forEach((header, index) => {
        doc.text(header, margin + (index * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
    });
    
    // Linha horizontal
    doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);
    currentY += 8;
    
    // Gerar dados do mês
    generateMonthData(doc, year, month, currentY, margin, cellWidth, cellHeight);
    
    // Rodapé
    doc.setFontSize(8);
    doc.setTextColor(0, 0, 0); // Reset to black
    doc.text('Criado por Sd PM Botelho', pageWidth / 2, 290, { align: 'center' });
    
    // Download
    doc.save(`Escala_${monthNames[month]}_${year}.pdf`);
}

function generateMonthData(doc, year, month, startY, margin, cellWidth, cellHeight) {
    let currentY = startY;
    const daySequence = ['A', 'C', 'D', 'B'];
    const nightSequence = ['B', 'A', 'C', 'D'];
    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const baseDate = new Date(2025, 7, 25);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    doc.setFont(undefined, 'normal');
    doc.setFontSize(9);
    
    // Gerar linhas dos dias
    for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = new Date(year, month, day);
        const dayOfWeek = weekDays[currentDate.getDay()];
        const daysDifference = Math.floor((currentDate - baseDate) / (1000 * 60 * 60 * 24));
        const sequenceIndex = ((daysDifference % 4) + 4) % 4;
        
        const dayShift = daySequence[sequenceIndex];
        const nightShift = nightSequence[sequenceIndex];
        
        const annotationKey = `${year}-${month}-${day}`;
        const annotation = annotations[annotationKey] || '';
        
        // Data
        doc.setTextColor(0, 0, 0);
        doc.text(day.toString(), margin + (0 * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
        
        // Dia da semana com anotação
        const dayWeekText = annotation ? `${dayOfWeek}\n${annotation.substring(0, 15)}` : dayOfWeek;
        doc.text(dayWeekText, margin + (1 * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
        
        // Dia - destacar se for a equipe selecionada
        if (currentTeam && dayShift === currentTeam) {
            doc.setFillColor(0, 0, 0); // Fundo preto
            doc.rect(margin + (2 * cellWidth), currentY - 5, cellWidth, cellHeight - 1, 'F');
            doc.setTextColor(255, 255, 255); // Texto branco
            doc.setFont(undefined, 'bold');
        } else {
            doc.setTextColor(0, 0, 0);
            doc.setFont(undefined, 'normal');
        }
        doc.text(dayShift, margin + (2 * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
        
        // Noite - destacar se for a equipe selecionada
        if (currentTeam && nightShift === currentTeam) {
            doc.setFillColor(0, 0, 0); // Fundo preto
            doc.rect(margin + (3 * cellWidth), currentY - 5, cellWidth, cellHeight - 1, 'F');
            doc.setTextColor(255, 255, 255); // Texto branco
            doc.setFont(undefined, 'bold');
        } else {
            doc.setTextColor(0, 0, 0);
            doc.setFont(undefined, 'normal');
        }
        doc.text(nightShift, margin + (3 * cellWidth) + (cellWidth / 2), currentY, { align: 'center' });
        
        currentY += cellHeight;
        
        // Nova página se necessário
        if (currentY > 270) {
            doc.addPage();
            currentY = 20;
        }
    }
    
    return currentY;
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    loadAnnotations(); // Carrega tanto annotations quanto team
    updateTitle();
    generateSchedule();
    
    document.getElementById('prev-month').addEventListener('click', function() {
        currentMonth--;
        if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
        }
        updateTitle();
        generateSchedule();
    });
    
    document.getElementById('next-month').addEventListener('click', function() {
        currentMonth++;
        if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
        }
        updateTitle();
        generateSchedule();
    });
    
    document.getElementById('team-select').addEventListener('change', function(e) {
        currentTeam = e.target.value;
        saveAnnotations(); // Salvar junto com annotations
        generateSchedule();
    });
    
    // Modal event listeners
    document.getElementById('save-btn').addEventListener('click', saveAnnotation);
    document.getElementById('cancel-btn').addEventListener('click', closeAnnotationModal);
    document.querySelector('.close-btn').addEventListener('click', closeAnnotationModal);
    
    // Fechar modal ao clicar fora
    document.getElementById('annotation-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeAnnotationModal();
        }
    });
    
    // Salvar com Enter
    document.getElementById('annotation-input').addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && e.ctrlKey) {
            saveAnnotation();
        }
    });
    
    // PDF modal event listeners
    document.getElementById('pdf-btn').addEventListener('click', openPdfModal);
    document.getElementById('generate-pdf-btn').addEventListener('click', generatePDF);
    document.getElementById('cancel-pdf-btn').addEventListener('click', closePdfModal);
    document.querySelector('.pdf-close').addEventListener('click', closePdfModal);
    
    // Fechar modal PDF ao clicar fora
    document.getElementById('pdf-modal').addEventListener('click', function(e) {
        if (e.target === this) {
            closePdfModal();
        }
    });
});