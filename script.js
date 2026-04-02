document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const campaignForm = document.getElementById('campaignForm');
    const campaignGrid = document.getElementById('campaignGrid');
    const searchInput = document.getElementById('searchInput');
    const sortSelect = document.getElementById('sortSelect');
    const exportCsvBtn = document.getElementById('exportCsvBtn');

    // Stats Elements
    const statTotal = document.getElementById('stat-total');
    const statAvgCtr = document.getElementById('stat-avg-ctr');
    const statAvgCr = document.getElementById('stat-avg-cr');

    // State
    let campaigns = JSON.parse(localStorage.getItem('campaigns')) || [];
    let filteredCampaigns = [...campaigns];
    let editingId = null;

    // Initial Render
    updateDashboard();

    // Event Listeners
    campaignForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('campaignName').value;
        const impressions = parseInt(document.getElementById('impressions').value);
        const clicks = parseInt(document.getElementById('clicks').value);
        const conversions = parseInt(document.getElementById('conversions').value);

        if (validateInputs(impressions, clicks, conversions)) {
            const ctr = calculateCTR(clicks, impressions);
            const cr = calculateConvRate(conversions, clicks);

            if (editingId) {
                // Update existing
                const index = campaigns.findIndex(c => c.id === editingId);
                if (index !== -1) {
                    campaigns[index] = { ...campaigns[index], name, impressions, clicks, conversions, ctr, cr };
                    showToast('Campaign updated successfully!', 'success');
                }
                editingId = null;
                document.querySelector('#campaignForm button[type="submit"]').textContent = 'Add Campaign';
            } else {
                // Create new
                const newCampaign = {
                    id: Date.now(),
                    name,
                    impressions,
                    clicks,
                    conversions,
                    ctr,
                    cr,
                    date: new Date().toLocaleDateString()
                };
                campaigns.push(newCampaign);
                showToast('Campaign added successfully!', 'success');
            }

            saveData();
            updateDashboard();
            campaignForm.reset();
        }
    });

    searchInput.addEventListener('input', updateDashboard);
    sortSelect.addEventListener('change', updateDashboard);
    exportCsvBtn.addEventListener('click', exportToCSV);

    // Core Functions
    function updateDashboard() {
        applyFiltersAndSort();
        renderCards();
        updateSummaryStats();
    }

    function applyFiltersAndSort() {
        const searchTerm = searchInput.value.toLowerCase();
        const sortBy = sortSelect.value;

        // Filtering
        filteredCampaigns = campaigns.filter(c => 
            c.name.toLowerCase().includes(searchTerm)
        );

        // Sorting
        filteredCampaigns.sort((a, b) => {
            const ctrA = parseFloat(calculateCTR(a.clicks, a.impressions));
            const ctrB = parseFloat(calculateCTR(b.clicks, b.impressions));
            const crA = parseFloat(calculateConvRate(a.conversions, a.clicks));
            const crB = parseFloat(calculateConvRate(b.conversions, b.clicks));

            switch(sortBy) {
                case 'ctr-desc': return ctrB - ctrA;
                case 'cr-desc': return crB - crA;
                case 'impressions-desc': return b.impressions - a.impressions;
                default: return b.id - a.id;
            }
        });
    }

    function renderCards() {
        campaignGrid.innerHTML = '';

        if (filteredCampaigns.length === 0) {
            campaignGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem; background: white; border-radius: 16px; color: var(--text-muted);">
                    <p>No campaigns found matching your criteria.</p>
                </div>
            `;
            return;
        }

        filteredCampaigns.forEach(campaign => {
            const ctr = calculateCTR(campaign.clicks, campaign.impressions);
            const cr = calculateConvRate(campaign.conversions, campaign.clicks);
            const date = campaign.date || '3/25/2026'; // Fallback for legacy data

            const card = document.createElement('div');
            card.className = 'campaign-card';
            card.innerHTML = `
                <div class="campaign-header">
                    <div>
                        <h3 class="campaign-name">${campaign.name}</h3>
                        <span class="campaign-date">Created on ${date}</span>
                    </div>
                    <div class="card-actions">
                        <button class="btn-icon" onclick="editCampaign(${campaign.id})" title="Edit">
                            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                        </button>
                        <button class="btn-icon delete" onclick="deleteCampaign(${campaign.id})" title="Delete">
                            <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                </div>

                <div class="metric-row">
                    <div class="metric-item">
                        <span class="metric-val">${campaign.impressions.toLocaleString()}</span>
                        <span class="metric-label">Imps</span>
                    </div>
                    <div class="metric-item">
                        <span class="metric-val">${campaign.clicks.toLocaleString()}</span>
                        <span class="metric-label">Clicks</span>
                    </div>
                    <div class="metric-item">
                        <span class="metric-val">${campaign.conversions.toLocaleString()}</span>
                        <span class="metric-label">Conv</span>
                    </div>
                </div>

                <div class="card-progress">
                    <div class="progress-group">
                        <div class="progress-header">
                            <span>Click-Through Rate (CTR)</span>
                            <span>${ctr}%</span>
                        </div>
                        <div class="pb-container">
                            <div class="pb-fill pb-ctr" style="width: ${Math.min(ctr, 100)}%"></div>
                        </div>
                    </div>
                    <div class="progress-group">
                        <div class="progress-header">
                            <span>Conversion Rate</span>
                            <span>${cr}%</span>
                        </div>
                        <div class="pb-container">
                            <div class="pb-fill pb-cr" style="width: ${Math.min(cr, 100)}%"></div>
                        </div>
                    </div>
                </div>
            `;
            campaignGrid.appendChild(card);
        });
    }

    function updateSummaryStats() {
        const total = campaigns.length;
        statTotal.textContent = total;

        if (total === 0) {
            statAvgCtr.textContent = '0.00%';
            statAvgCr.textContent = '0.00%';
            return;
        }

        const totalCtr = campaigns.reduce((acc, curr) => acc + parseFloat(calculateCTR(curr.clicks, curr.impressions)), 0);
        const totalCr = campaigns.reduce((acc, curr) => acc + parseFloat(calculateConvRate(curr.conversions, curr.clicks)), 0);
        
        const avgCtr = (totalCtr / total).toFixed(2);
        const avgCr = (totalCr / total).toFixed(2);

        statAvgCtr.textContent = `${avgCtr}%`;
        statAvgCr.textContent = `${avgCr}%`;
    }

    function calculateCTR(clicks, impressions) {
        return impressions === 0 ? 0 : ((clicks / impressions) * 100).toFixed(2);
    }

    function calculateConvRate(conversions, clicks) {
        return clicks === 0 ? 0 : ((conversions / clicks) * 100).toFixed(2);
    }

    function validateInputs(imps, clicks, convs) {
        if (clicks > imps) { alert('Clicks cannot exceed impressions.'); return false; }
        if (convs > clicks) { alert('Conversions cannot exceed clicks.'); return false; }
        return true;
    }

    function saveData() {
        localStorage.setItem('campaigns', JSON.stringify(campaigns));
    }

    function exportToCSV() {
        if (campaigns.length === 0) {
            alert('No data to export.');
            return;
        }

        const headers = ['Name', 'Impressions', 'Clicks', 'Conversions', 'CTR (%)', 'Conversion Rate (%)', 'Date'];
        const rows = campaigns.map(c => [
            c.name, c.impressions, c.clicks, c.conversions, c.ctr, c.cr, c.date
        ]);

        let csvContent = "data:text/csv;charset=utf-8," 
            + headers.join(",") + "\n"
            + rows.map(e => e.join(",")).join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `campaign_data_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast('Export successful!', 'success');
    }

    // Global Functions for inline onclick handlers
    window.editCampaign = (id) => {
        const campaign = campaigns.find(c => c.id === id);
        if (!campaign) return;

        document.getElementById('campaignName').value = campaign.name;
        document.getElementById('impressions').value = campaign.impressions;
        document.getElementById('clicks').value = campaign.clicks;
        document.getElementById('conversions').value = campaign.conversions;
        
        editingId = id;
        document.querySelector('#campaignForm button[type="submit"]').textContent = 'Update Campaign';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.deleteCampaign = (id) => {
        if (confirm('Are you sure you want to delete this campaign?')) {
            campaigns = campaigns.filter(c => c.id !== id);
            saveData();
            updateDashboard();
            showToast('Campaign deleted successfully!', 'success');
        }
    };

    function showToast(message, type = 'success') {
        const container = document.getElementById('toastContainer');
        if (!container) return; // Guard clause in case HTML isn't updated yet

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        // Add exact icons based on type for extra polish
        const icon = type === 'success' 
            ? '<svg width="20" height="20" fill="none" stroke="var(--secondary)" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>'
            : '<svg width="20" height="20" fill="none" stroke="#ef4444" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>';
        
        toast.innerHTML = `${icon} <span>${message}</span>`;
        container.appendChild(toast);
        
        setTimeout(() => toast.remove(), 3000);
    }
});
