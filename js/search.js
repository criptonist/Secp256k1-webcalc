/* -------------------------------------------------------------------------------------*/
/* ----------------------------------- CRIPTONIST.COM ----------------------------------*/
/* ------------------------------ Channel t.me/CRIPTONIST ------------------------------*/
/* -------------------------------------------------------------------------------------*/
/* --Thank you for using my software for your calculations. I hope you find it useful.--*/
/* --The software does not collect data and operates exclusively on the user's device.--*/
/* -------------------------------------------------------------------------------------*/

function setupSearchPlus() {
    const searchBtn = document.getElementById('searchBtn');
    const copyBtn = document.getElementById('copySearchBtn');

    if (searchBtn) searchBtn.addEventListener('click', calculateSearchPlus);
    if (copyBtn) copyBtn.addEventListener('click', copySearchResults);
}

async function calculateSearchPlus() {
    if (!isServerOnline()) {
        showNotification('Start Python server first! Command: python server.py', true);
        checkServerStatus();
        return;
    }

    const privateKey = document.getElementById('searchPrivKey')?.value.trim();
    const bits = parseInt(document.getElementById('searchBits')?.value || '1');
    const resultDiv = document.getElementById('searchResult');
    const contentDiv = document.getElementById('searchContent');
    const searchBtn = document.getElementById('searchBtn');

    if (!privateKey) {
        showNotification('Enter private key in HEX format', true);
        return;
    }

    let privKey = privateKey.replace(/^0x/i, '').trim();

    if (!validateHexInput(privKey)) {
        showNotification('Invalid HEX format. Use only: 0-9, a-f, A-F', true);
        return;
    }

    if (bits < 1 || bits > 4) {
        showNotification('Bits must be between 1 and 4', true);
        return;
    }

    showButtonLoading(searchBtn, 'Calculate Range');

    if (resultDiv) resultDiv.classList.add('show');
    if (contentDiv) showLoading('searchContent', `Calculating range reduction (${bits} bits, ${1 << bits} points)...`);

    try {
        const data = await callServer('search-plus', {
            priv: privKey,
            bits: bits
        });

        showSearchPlusResults(data);
        showNotification(`Range reduction calculated successfully! Generated ${data.points.length} points.`);

    } catch (error) {
        console.error('Search plus error:', error);
        if (contentDiv) {
            contentDiv.innerHTML = `
                <div class="error-message">
                    <strong>Error:</strong> ${escapeHtml(error.message)}
                </div>
            `;
        }
        showNotification(`Error: ${error.message}`, true);
    } finally {
        restoreButton(searchBtn);
    }
}

/**
 * Escapes special HTML characters to prevent broken markup / XSS when
 * inserting server-provided or user-provided strings into innerHTML.
 */
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function showSearchPlusResults(data) {
    const contentDiv = document.getElementById('searchContent');
    if (!contentDiv) return;

    const inputKey = escapeHtml(stripZeros(data.input));
    const bits = escapeHtml(data.bits);
    const totalCount = escapeHtml(data.total_count);
    const pubX = escapeHtml(data.original_pubkey?.x || '');
    const pubY = escapeHtml(data.original_pubkey?.y || '');

    let html = `
        <div class="search-summary-block search-summary">
            <div class="summary-row">
                <strong class="summary-label">Input Private Key:</strong>
                <span class="summary-value">${inputKey}</span>
            </div>
            <div class="summary-row">
                <strong class="summary-label">Bits:</strong>
                <span class="summary-muted">${bits} (${totalCount} points)</span>
            </div>
            <div class="summary-row">
                <strong class="summary-label">Original Public Key:</strong>
                <span class="summary-value">X: ${pubX} Y: ${pubY}</span>
            </div>
        </div>

        <div class="result-section">
            <h4>Generated Points and Private Keys</h4>
    `;

    html += '<div class="points-grid">';

    data.points.forEach((point, index) => {
        const x = escapeHtml(point.x);
        const y = escapeHtml(point.y);
        const privateKey = escapeHtml(stripZeros(point.private_key));

        html += `
            <div class="search-point-block">
                <div class="point-header">
                    <span class="point-coords">
                        X: <span class="coord-value">${x}</span><br>
                        Y: <span class="coord-value">${y}</span>
                    </span>
                </div>
                <div class="private-key-line key-line-spaced">
                    <span class="private-label key-label">Private Key:</span>
                    <span class="private-key-value key-value">${privateKey}</span>
                    <button class="copy-btn key-copy"
                            type="button" data-private-key="${privateKey}">Copy</button>
                </div>
            </div>
        `;
    });

    html += `
            </div>
        </div>
    `;
    contentDiv.innerHTML = html;

    if (typeof addHistory === 'function') {
        try {
            const privateKeys = data.points
                .map(point => stripZeros(point.private_key))
                .join('\n');

            const details = `Input Private Key: ${stripZeros(data.input)}
    Bits: ${data.bits}
    Total Points: ${data.total_count}
    Private Key:
    ${privateKeys}`;

            const history = JSON.parse(
                localStorage.getItem('criptonist_operation_history') || '[]' 
            );

            const alreadyExists = history.some(item =>
                item.title === 'Search Plus' &&
                item.details === details
            );

            if (!alreadyExists) {
                addHistory('Search Plus', details);
            }
        } catch (error) {
            console.error('Search Plus history error:', error);
        }
    }

    contentDiv.querySelectorAll('.copy-btn[data-private-key]').forEach(btn => {
        btn.addEventListener('click', () => {
            copyToClipboard(btn.getAttribute('data-private-key'));
        });
    });
}

async function copySearchResults() {
    const resultDiv = document.getElementById('searchContent');
    if (!resultDiv || !resultDiv.textContent || resultDiv.textContent.includes('Loading')) {
        showNotification('No results to copy', true);
        return;
    }

    const text = resultDiv.innerText;
    await copyToClipboard(text);
}
