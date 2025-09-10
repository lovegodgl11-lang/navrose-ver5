// Global data arrays
let orders = [];
let customerData = {};
let reminders = [];
let expenses = [];
let investments = [];
let workerProduction = [];
let napBookData = [];
let alertSettings = {};
let alterations = []; // New array for alteration data
let marketItems = [];
let editingOrderId = null;
let editingAlterationId = null;
let editingReminderId = null;
let editingNapId = null;
let editingProductionId = null;
let editingEstimatorId = null;
let editingExpenseId = null;
let editingInvestmentId = null;

// Utility functions
function uid() { return Date.now() + Math.floor(Math.random() * 1000); }
function escapeHtml(text) { return text ? text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;") : ''; }
function toYMD(dateString) { return dateString ? new Date(dateString).toISOString().slice(0, 10) : 'N/A'; }
function todayYMD() { return new Date().toISOString().slice(0, 10); }
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.style.display = 'block';
    setTimeout(() => { toast.style.display = 'none'; }, 3000);
}

// Function to handle payment
function receivePayment(id, type) {
    const amount = prompt("Enter amount received:");
    if (amount === null || isNaN(amount) || parseFloat(amount) <= 0) {
        return;
    }
    const numericAmount = parseFloat(amount);
    let transaction = {};

    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (!order) { showToast('Order not found!'); return; }
        const currentPaid = parseFloat(order.receivedPayment || 0);
        order.receivedPayment = (currentPaid + numericAmount).toFixed(2);
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: order.customerName,
            mobile: order.mobile,
            type: 'Payment Received',
            notes: `Payment received for order no. ${order.orderNo}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'order'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for order ${order.orderNo}`);
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (!alteration) { showToast('Alteration not found!'); return; }
        const currentPaid = parseFloat(alteration.receivedPayment || 0);
        alteration.receivedPayment = (currentPaid + numericAmount).toFixed(2);
        transaction = {
            id: uid(),
            date: todayYMD(),
            customerName: alteration.customerName,
            mobile: alteration.mobile,
            type: 'Payment Received',
            notes: `Payment received for alteration on ${alteration.date}`,
            amount: numericAmount,
            originalId: id,
            originalType: 'alteration'
        };
        showToast(`₹${numericAmount.toFixed(2)} received for alteration`);
    }
    saveAll();
    fillOrdersTable();
}

function toggleCompleteStatus(id, type) {
    if (type === 'order') {
        const order = orders.find(o => o.id === Number(id));
        if (order) {
            order.isComplete = !order.isComplete;
            saveAll();
            showToast(`Order status updated to ${order.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    } else if (type === 'alteration') {
        const alteration = alterations.find(a => a.id === Number(id));
        if (alteration) {
            alteration.isComplete = !alteration.isComplete;
            saveAll();
            showToast(`Alteration status updated to ${alteration.isComplete ? 'Complete' : 'Pending'}`);
            fillOrdersTable();
        }
    }
}

// Data Management
function saveAll() {
    const data = { orders, customerData, reminders, expenses, investments, workerProduction, napBookData, alertSettings, alterations, marketItems };
    localStorage.setItem('ns_app_data', JSON.stringify(data));
}

function loadAll() {
    try {
        const storedData = JSON.parse(localStorage.getItem('ns_app_data'));
        if (storedData) {
            orders = storedData.orders || [];
            customerData = storedData.customerData || {};
            reminders = storedData.reminders || [];
            expenses = storedData.expenses || [];
            investments = storedData.investments || [];
            workerProduction = storedData.workerProduction || [];
            napBookData = storedData.napBookData || {};
            alertSettings = storedData.alertSettings || {};
            alterations = storedData.alterations || [];
            marketItems = storedData.marketItems || [];
        }
    } catch (e) {
        console.error("Failed to load data from localStorage", e);
    }
}

// --- Tab Rendering Functions ---

// Dashboard
function renderDashboard() {
    const appContent = document.getElementById('app-content');
    const totalOrders = orders.length;
    const totalAlterations = alterations.length;
    const totalIncome = orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0);
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    const netProfit = totalIncome - totalExpense;
    const monthlyData = {};
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    for (let i = 0; i < 6; i++) {
        const d = new Date(currentYear, currentMonth - i, 1);
        const monthYear = `${d.toLocaleString('default', { month: 'short' })}-${d.getFullYear()}`;
        monthlyData[monthYear] = { income: 0, expense: 0 };
    }
    orders.forEach(o => { const date = new Date(o.receivedDate || o.bookingDate); const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`; if (monthlyData[monthYear]) { monthlyData[monthYear].income += parseFloat(o.receivedPayment || 0); } });
    alterations.forEach(a => { const date = new Date(a.date); const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`; if (monthlyData[monthYear]) { monthlyData[monthYear].income += parseFloat(a.receivedPayment || 0); } });
    expenses.forEach(e => { const date = new Date(e.date); const monthYear = `${date.toLocaleString('default', { month: 'short' })}-${date.getFullYear()}`; if (monthlyData[monthYear]) { monthlyData[monthYear].expense += parseFloat(e.amount || 0); } });
    const chartLabels = Object.keys(monthlyData).reverse();
    const chartIncomeData = Object.values(monthlyData).map(m => m.income).reverse();
    const chartExpenseData = Object.values(monthlyData).map(m => m.expense).reverse();
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Dashboard</h2>
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100"><h4 class="text-sm text-blue-700">Total Orders</h4><p class="text-2xl font-bold mt-1 text-blue-800">${totalOrders + totalAlterations}</p></div>
            <div class="p-4 border rounded shadow-sm bg-green-100"><h4 class="text-sm text-green-700">Total Income</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${totalIncome.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-red-100"><h4 class="text-sm text-red-700">Total Expense</h4><p class="text-2xl font-bold mt-1 text-red-800">₹${totalExpense.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm ${netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'}"><h4 class="text-sm text-gray-600">Net Profit</h4><p class="text-2xl font-bold mt-1">₹${netProfit.toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-4"><h3 class="text-xl font-semibold mb-3">Last 6 Months Income vs. Expense</h3>
            <div class="chart-container" style="height: 350px;"><canvas id="incomeExpenseChart"></canvas></div>
        </div>
    `;
    const ctx = document.getElementById('incomeExpenseChart').getContext('2d');
    new Chart(ctx, { type: 'bar', data: { labels: chartLabels, datasets: [{ label: 'Income', data: chartIncomeData, backgroundColor: 'rgba(75, 192, 192, 0.6)', borderColor: 'rgba(75, 192, 192, 1)', borderWidth: 1 }, { label: 'Expense', data: chartExpenseData, backgroundColor: 'rgba(255, 99, 132, 0.6)', borderColor: 'rgba(255, 99, 132, 1)', borderWidth: 1 }] },
        options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, title: { display: true, text: 'Amount (₹)' } } } }
    });
}

// Orders
function renderOrdersTable() {
    const appContent = document.getElementById('app-content');
    const allItems = [...orders.map(o => ({...o, isOrder: true})), ...alterations.map(a => ({...a, isAlteration: true}))];
    const totalAmountDue = allItems.reduce((sum, item) => {
        if(item.isOrder) {
            return sum + (parseFloat(item.totalAmount || 0) - parseFloat(item.receivedPayment || 0));
        }
        return sum + (parseFloat(item.amount || 0) - parseFloat(item.receivedPayment || 0));
    }, 0);
    const totalReceived = orders.reduce((sum, o) => sum + parseFloat(o.receivedPayment || 0), 0) + alterations.reduce((sum, a) => sum + parseFloat(a.receivedPayment || 0), 0);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Orders & Alterations</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100"><h4 class="text-sm text-blue-700">Total Orders</h4><p class="text-2xl font-bold mt-1 text-blue-800">${orders.length + alterations.length}</p></div>
            <div class="p-4 border rounded shadow-sm bg-red-100"><h4 class="text-sm text-red-700">Total Amount Due</h4><p class="text-2xl font-bold mt-1 text-red-800">₹${totalAmountDue.toFixed(2)}</p></div>
            <div class="p-4 border rounded shadow-sm bg-green-100"><h4 class="text-sm text-green-700">Total Received</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${totalReceived.toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-3">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Records</h3>
                <input type="text" id="order-search" class="form-input w-48" placeholder="Search orders..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Order No./Type</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Total</th><th class="py-2 px-3 border-b">Paid</th><th class="py-2 px-3 border-b">Due</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="orders-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('order-search').addEventListener('input', fillOrdersTable);
    fillOrdersTable();
}

function fillOrdersTable() {
    const tbody = document.getElementById('orders-tbody');
    const searchValue = document.getElementById('order-search').value.toLowerCase();
    const allItems = [...orders.map(o => ({...o, type: 'order', displayId: o.orderNo})), ...alterations.map(a => ({...a, type: 'alteration', displayId: `ALT-${a.id}`}))];
    
    const filteredItems = allItems.filter(item => 
        (item.customerName && item.customerName.toLowerCase().includes(searchValue)) || 
        (item.mobile && item.mobile.includes(searchValue)) ||
        (item.displayId && item.displayId.toLowerCase().includes(searchValue))
    ).sort((a,b) => new Date(b.date || b.bookingDate) - new Date(a.date || a.bookingDate));

    if (filteredItems.length === 0) { 
        tbody.innerHTML = `<tr><td colspan="8" class="py-4 text-center text-gray-500">No records found.</td></tr>`; 
        return; 
    }

    const rows = filteredItems.map(item => {
        let totalAmount, paid, dueAmount, status, notes;
        if (item.type === 'order') {
            totalAmount = parseFloat(item.totalAmount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.orderType;
        } else { // alteration
            totalAmount = parseFloat(item.amount || 0);
            paid = parseFloat(item.receivedPayment || 0);
            dueAmount = totalAmount - paid;
            status = item.isComplete ? 'Completed' : 'Pending';
            notes = item.notes;
        }

        const statusColor = status === 'Completed' ? 'text-green-600' : 'text-red-600';
        
        return `
            <tr>
                <td class="py-2 px-3 border-b">${toYMD(item.date || item.bookingDate)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.displayId)}</td>
                <td class="py-2 px-3 border-b">${escapeHtml(item.customerName)}</td>
                <td class="py-2 px-3 border-b">₹${totalAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${paid.toFixed(2)}</td>
                <td class="py-2 px-3 border-b">₹${dueAmount.toFixed(2)}</td>
                <td class="py-2 px-3 border-b ${statusColor}">${status}</td>
                <td class="py-2 px-3 border-b flex gap-1">
                    <button class="small-btn ghost" onclick="editItem('${item.id}', '${item.type}')">Edit</button>
                    <button class="small-btn ghost" onclick="deleteItem('${item.id}', '${item.type}')">Del</button>
                    <button class="small-btn primary" onclick="receivePayment('${item.id}', '${item.type}')">Pay</button>
                </td>
            </tr>
        `;
    }).join('');
    tbody.innerHTML = rows;
}

function editItem(id, type) {
    if(type === 'order') {
        editOrder(id);
    } else if (type === 'alteration') {
        editAlteration(id);
    }
}

function deleteItem(id, type) {
    if(type === 'order') {
        deleteOrder(id);
    } else if (type === 'alteration') {
        deleteAlteration(id);
    }
}

function editOrder(id) { 
    renderNewOrderForm(); 
    const orderToEdit = orders.find(o => o.id === Number(id)); 
    if (!orderToEdit) { showToast('Order not found!'); return; }
    document.getElementById('order-no').value = orderToEdit.orderNo; document.getElementById('order-no').disabled = true; document.getElementById('order-type').value = orderToEdit.orderType;
    document.getElementById('customer-name').value = orderToEdit.customerName; document.getElementById('customer-mobile').value = orderToEdit.mobile; document.getElementById('booking-date').value = toYMD(orderToEdit.bookingDate);
    document.getElementById('delivery-date').value = toYMD(orderToEdit.deliveryDate); document.getElementById('total-amount').value = orderToEdit.totalAmount; document.getElementById('received-payment').value = orderToEdit.receivedPayment;
    document.getElementById('is-complete-toggle').checked = orderToEdit.isComplete;
    document.getElementById('order-notes').value = orderToEdit.notes; document.getElementById('alteration-amount').value = orderToEdit.alterationAmount || 0; 
    editingOrderId = Number(id); 
    showToast('Editing order...');
}
function deleteOrder(id) { if (confirm('Are you sure you want to delete this order?')) { orders = orders.filter(o => o.id !== Number(id)); saveAll(); showToast('Order deleted!'); fillOrdersTable(); } }

// New Suit Order
function renderNewOrderForm() {
    const appContent = document.getElementById('app-content');
    const newOrderNo = 'ORD-' + uid();
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">New Suit Order</h2>
        <div class="table-wrap p-4">
            <form id="order-form" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div><label class="block text-sm font-medium text-gray-700">Order No.</label><input type="text" id="order-no" class="form-input" value="${newOrderNo}" readonly required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Order Type</label><select id="order-type" class="form-select" required><option value="Suit">Suit</option><option value="Shirt">Shirt</option><option value="Pant">Pant</option><option value="Lehenga">Lehenga</option><option value="Blouse">Blouse</option></select></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Name</label><input type="text" id="customer-name" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Customer Mobile</label><input type="tel" id="customer-mobile" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Booking Date</label><input type="date" id="booking-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Delivery Date</label><input type="date" id="delivery-date" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Total Amount</label><input type="number" id="total-amount" class="form-input" required></div>
                    <div><label class="block text-sm font-medium text-gray-700">Received Payment</label><input type="number" id="received-payment" class="form-input" value="0"></div>
                    <div><label class="block text-sm font-medium text-gray-700">Alteration Amount</label><input type="number" id="alteration-amount" class="form-input" value="0"></div>
                    <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="is-complete-toggle"><span class="toggle-slider"></span></label></div>
                </div>
                <div><label class="block text-sm font-medium text-gray-700">Notes</label><textarea id="order-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary w-full">Save Order</button>
            </form>
        </div>
    `;
    document.getElementById('order-form').addEventListener('submit', handleOrderSubmit);
}
function handleOrderSubmit(e) {
    e.preventDefault();
    const newOrder = {
        id: editingOrderId || uid(), orderNo: document.getElementById('order-no').value, orderType: document.getElementById('order-type').value, customerName: document.getElementById('customer-name').value, mobile: document.getElementById('customer-mobile').value,
        bookingDate: document.getElementById('booking-date').value, deliveryDate: document.getElementById('delivery-date').value, totalAmount: document.getElementById('total-amount').value, receivedPayment: document.getElementById('received-payment').value,
        alterationAmount: document.getElementById('alteration-amount').value, isComplete: document.getElementById('is-complete-toggle').checked, notes: document.getElementById('order-notes').value
    };
    if (editingOrderId) { orders = orders.map(o => o.id === editingOrderId ? newOrder : o); editingOrderId = null; showToast('Order updated!'); } else { orders.push(newOrder); showToast('Order saved!'); }
    saveAll(); document.getElementById('order-form').reset();
    const customer = { name: newOrder.customerName, mobile: newOrder.mobile };
    if (!customerData[newOrder.mobile]) { customerData[newOrder.mobile] = customer; saveAll(); }
}

// Alterations
function renderAlterationsForm() {
    // FIX: Do not reset editingAlterationId here. Let the user's action handle it.
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alterations</h2>
        <div class="table-wrap mb-4 p-3">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Alteration</h3>
            <form id="alteration-form" class="space-y-3">
                <div><label class="text-sm">Customer Name</label><input type="text" id="alt-customer-name" class="form-input" required /></div>
                <div><label class="text-sm">Mobile Number</label><input type="tel" id="alt-mobile" class="form-input" required /></div>
                <div><label class="text-sm">Item</label><input type="text" id="alt-item" class="form-input" placeholder="e.g., Suit, Shirt" required /></div>
                <div><label class="text-sm">Alteration Details</label><textarea id="alt-notes" class="form-textarea" required></textarea></div>
                <div><label class="text-sm">Date</label><input type="date" id="alt-date" class="form-input" value="${todayYMD()}" required /></div>
                <div><label class="text-sm">Amount (₹)</label><input type="number" id="alt-amount" class="form-input" value="0" required /></div>
                <div class="flex items-center gap-2"><label class="text-sm font-medium text-gray-700">Is Complete?</label><label class="toggle-switch"><input type="checkbox" id="alt-is-complete-toggle"><span class="toggle-slider"></span></label></div>
                <button type="submit" class="small-btn primary">Save Alteration</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditAlteration()" id="cancel-alt-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-3">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h3 class="text-xl font-semibold">Alteration History</h3>
                <div class="flex gap-2 w-full md:w-auto">
                    <input type="date" id="alt-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="alt-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="alt-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Customer</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Details</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Paid</th><th class="py-2 px-3 border-b">Status</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="alteration-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('alteration-form').addEventListener('submit', handleAlterationSubmit);
    document.getElementById('alt-search').addEventListener('input', fillAlterationsTable);
    document.getElementById('alt-filter-from').addEventListener('change', fillAlterationsTable);
    document.getElementById('alt-filter-to').addEventListener('change', fillAlterationsTable);
    fillAlterationsTable();
}

function handleAlterationSubmit(e) {
    e.preventDefault();
    const newAlteration = {
        // FIX: Ensure ID is a number to match the stored data type
        id: Number(editingAlterationId) || uid(),
        date: document.getElementById('alt-date').value,
        customerName: document.getElementById('alt-customer-name').value,
        mobile: document.getElementById('alt-mobile').value,
        item: document.getElementById('alt-item').value,
        notes: document.getElementById('alt-notes').value,
        amount: parseFloat(document.getElementById('alt-amount').value || 0),
        isComplete: document.getElementById('alt-is-complete-toggle').checked
    };
    if (editingAlterationId) {
        const oldAlteration = alterations.find(alt => alt.id === Number(editingAlterationId));
        if (oldAlteration) {
            newAlteration.receivedPayment = oldAlteration.receivedPayment || 0;
        }
        alterations = alterations.map(alt => alt.id === Number(editingAlterationId) ? newAlteration : alt);
        showToast('Alteration updated.');
    } else {
        newAlteration.receivedPayment = 0;
        alterations.push(newAlteration);
        showToast('Alteration saved.');
    }
    editingAlterationId = null;
    document.getElementById('cancel-alt-btn').style.display = 'none';
    saveAll();
    fillAlterationsTable();
    document.getElementById('alteration-form').reset();
    const customer = { name: newAlteration.customerName, mobile: newAlteration.mobile };
    if (!customerData[newAlteration.mobile]) { customerData[newAlteration.mobile] = customer; saveAll(); }
}

function fillAlterationsTable() {
    const tbody = document.getElementById('alteration-tbody');
    const search = document.getElementById('alt-search').value.toLowerCase();
    const fromDate = document.getElementById('alt-filter-from').value;
    const toDate = document.getElementById('alt-filter-to').value;
    const filteredAlterations = alterations
        .filter(alt => {
            const matchesSearch = alt.customerName.toLowerCase().includes(search) || alt.mobile.includes(search) || alt.item.toLowerCase().includes(search) || alt.notes.toLowerCase().includes(search);
            const matchesDate = (!fromDate || alt.date >= fromDate) && (!toDate || alt.date <= toDate);
            return matchesSearch && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    const rows = filteredAlterations.map(alt => {
        const statusColor = alt.isComplete ? 'text-green-600' : 'text-red-600';
        return `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(alt.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.customerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.item)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(alt.notes)}</td>
            <td class="py-2 px-3 border-b">₹${alt.amount.toFixed(2)}</td>
            <td class="py-2 px-3 border-b">₹${(alt.receivedPayment || 0).toFixed(2)}</td>
            <td class="py-2 px-3 border-b ${statusColor}">${alt.isComplete ? 'Completed' : 'Pending'}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editAlteration('${alt.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteAlteration('${alt.id}')">Del</button></td>
        </tr>
    `}).join('');
    tbody.innerHTML = rows || `<tr><td colspan="8" class="py-4 text-center text-gray-500">No alteration entries found.</td></tr>`;
}

function editAlteration(id) {
    const alterationToEdit = alterations.find(alt => alt.id === Number(id));
    if (!alterationToEdit) { showToast('Alteration not found!'); return; }
    document.getElementById('alt-customer-name').value = alterationToEdit.customerName;
    document.getElementById('alt-mobile').value = alterationToEdit.mobile;
    document.getElementById('alt-item').value = alterationToEdit.item;
    document.getElementById('alt-notes').value = alterationToEdit.notes;
    document.getElementById('alt-date').value = alterationToEdit.date;
    document.getElementById('alt-amount').value = alterationToEdit.amount;
    document.getElementById('alt-is-complete-toggle').checked = alterationToEdit.isComplete;
    editingAlterationId = Number(id); // FIX: Store the ID as a number
    document.getElementById('cancel-alt-btn').style.display = 'inline-block';
    showToast('Editing alteration...');
}

function cancelEditAlteration() {
    editingAlterationId = null;
    document.getElementById('alteration-form').reset();
    document.getElementById('cancel-alt-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteAlteration(id) {
    if (confirm('Are you sure you want to delete this alteration entry?')) {
        alterations = alterations.filter(alt => alt.id !== Number(id));
        saveAll();
        showToast('Alteration deleted.');
        fillAlterationsTable();
    }
}

// Payments Tab
function renderPayments() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Payments Ledgers</h2>
        <div class="flex gap-4 mb-8">
            <button class="btn btn-primary" onclick="showExpenseLedger()">Expense Ledger</button>
            <button class="btn btn-primary" onclick="showInvestmentLedger()">Investment Ledger</button>
        </div>
        <div id="ledger-view">
            <p class="text-gray-500">Please select a ledger to view details.</p>
        </div>
    `;
}

function showExpenseLedger() {
    editingExpenseId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Expense Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Expense</h4>
            <form id="expense-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="exp-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Category</label><select id="exp-type" class="form-select" required>
                        <option value="">Select Category</option>
                        <option value="Home Bill">Home Bill</option>
                        <option value="Foods">Foods</option>
                        <option value="Shop Bills">Shop Bills</option>
                        <option value="Shop Material">Shop Material</option>
                        <option value="Worker Salary">Worker Salary</option>
                        <option value="School Fee">School Fee</option>
                        <option value="Extra Expense">Extra Expense</option>
                    </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="exp-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="exp-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Expense</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditExpense()" id="cancel-exp-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h4 class="font-semibold text-lg">Expense History</h4>
                <div class="flex gap-2 w-full md:w-auto">
                    <select id="exp-filter-category" class="form-select w-full md:w-auto">
                        <option value="">All Categories</option>
                        <option value="Home Bill">Home Bill</option>
                        <option value="Foods">Foods</option>
                        <option value="Shop Bills">Shop Bills</option>
                        <option value="Shop Material">Shop Material</option>
                        <option value="Worker Salary">Worker Salary</option>
                        <option value="School Fee">School Fee</option>
                        <option value="Extra Expense">Extra Expense</option>
                    </select>
                    <input type="date" id="exp-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="exp-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="exp-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Category</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="expense-tbody"></tbody>
                    <tfoot id="expense-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('expense-form').addEventListener('submit', handleExpenseSubmit);
    document.getElementById('exp-search').addEventListener('input', fillExpensesTable);
    document.getElementById('exp-filter-from').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-to').addEventListener('change', fillExpensesTable);
    document.getElementById('exp-filter-category').addEventListener('change', fillExpensesTable);
    fillExpensesTable();
}

function fillExpensesTable() {
    const tbody = document.getElementById('expense-tbody');
    const search = document.getElementById('exp-search').value.toLowerCase();
    const categoryFilter = document.getElementById('exp-filter-category').value;
    const fromDate = document.getElementById('exp-filter-from').value;
    const toDate = document.getElementById('exp-filter-to').value;
    let totalAmount = 0;
    const filteredExpenses = expenses
        .filter(e => {
            const matchesSearch = e.notes.toLowerCase().includes(search);
            const matchesCategory = !categoryFilter || e.type === categoryFilter;
            const matchesDate = (!fromDate || e.date >= fromDate) && (!toDate || e.date <= toDate);
            return matchesSearch && matchesCategory && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredExpenses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">No expenses found.</td></tr>`;
        document.getElementById('expense-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹0.00</td><td class="py-2 px-3 border-t-2"></td></tr>`;
        return;
    }

    const rows = filteredExpenses.map(e => {
        totalAmount += parseFloat(e.amount);
        return `<tr>
            <td class="py-2 px-3 border-b">${toYMD(e.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(e.type)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(e.notes)}</td>
            <td class="py-2 px-3 border-b">₹${parseFloat(e.amount).toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editExpense('${e.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteExpense('${e.id}')">Del</button></td>
        </tr>`;
    }).join('');
    tbody.innerHTML = rows;
    document.getElementById('expense-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹${totalAmount.toFixed(2)}</td><td class="py-2 px-3 border-t-2"></td></tr>`;
}

function handleExpenseSubmit(e) {
    e.preventDefault();
    const date = document.getElementById('exp-date').value;
    const type = document.getElementById('exp-type').value;
    const notes = document.getElementById('exp-notes').value;
    const amount = parseFloat(document.getElementById('exp-amount').value || 0);
    if (editingExpenseId) {
        const expenseIndex = expenses.findIndex(exp => exp.id === Number(editingExpenseId));
        if (expenseIndex !== -1) {
            expenses[expenseIndex] = { id: Number(editingExpenseId), date, type, notes, amount };
            showToast('Expense updated!');
        }
        editingExpenseId = null;
        document.getElementById('cancel-exp-btn').style.display = 'none';
    } else {
        expenses.push({ id: uid(), date, type, notes, amount });
        showToast('Expense added!');
    }
    saveAll();
    fillExpensesTable();
    document.getElementById('expense-form').reset();
}

function editExpense(id) {
    const expenseToEdit = expenses.find(exp => exp.id === Number(id));
    if (!expenseToEdit) { showToast('Expense not found!'); return; }
    document.getElementById('exp-date').value = expenseToEdit.date;
    document.getElementById('exp-type').value = expenseToEdit.type;
    document.getElementById('exp-notes').value = expenseToEdit.notes;
    document.getElementById('exp-amount').value = expenseToEdit.amount;
    editingExpenseId = id;
    document.getElementById('cancel-exp-btn').style.display = 'inline-block';
    showToast('Editing expense...');
}

function cancelEditExpense() {
    editingExpenseId = null;
    document.getElementById('expense-form').reset();
    document.getElementById('cancel-exp-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteExpense(id) {
    if (confirm('Are you sure you want to delete this expense?')) {
        expenses = expenses.filter(exp => exp.id !== Number(id));
        saveAll();
        showToast('Expense deleted!');
        fillExpensesTable();
    }
}

function showInvestmentLedger() {
    editingInvestmentId = null;
    const ledgerView = document.getElementById('ledger-view');
    const totalInvestment = investments.reduce((sum, i) => sum + parseFloat(i.amount || 0), 0);
    ledgerView.innerHTML = `
        <h3 class="text-xl font-semibold mb-3">Investment Ledger</h3>
        <div class="table-wrap p-4 mb-4">
            <h4 class="font-semibold mb-3">Add/Edit Investment</h4>
            <form id="investment-form" class="space-y-2">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div><label class="text-sm">Date</label><input type="date" id="inv-date" class="form-input" value="${todayYMD()}" required></div>
                    <div><label class="text-sm">Category</label><select id="inv-type" class="form-select" required>
                        <option value="">Select Category</option>
                        <option value="Stock">Stock</option>
                        <option value="Mutual Fund">Mutual Fund</option>
                        <option value="Real Estate">Real Estate</option>
                        <option value="Other">Other</option>
                    </select></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Description</label><input type="text" id="inv-notes" class="form-input" placeholder="Description" required></div>
                    <div class="col-span-1 md:col-span-2"><label class="text-sm">Amount (₹)</label><input type="number" id="inv-amount" class="form-input" placeholder="Amount (₹)" required></div>
                </div>
                <button type="submit" class="btn btn-primary">Save Investment</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditInvestment()" id="cancel-inv-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <div class="flex flex-col md:flex-row justify-between items-center mb-4 gap-4">
                <h4 class="font-semibold text-lg">Investment History</h4>
                <div class="flex gap-2 w-full md:w-auto">
                    <select id="inv-filter-category" class="form-select w-full md:w-auto">
                        <option value="">All Categories</option>
                        <option value="Stock">Stock</option>
                        <option value="Mutual Fund">Mutual Fund</option>
                        <option value="Real Estate">Real Estate</option>
                        <option value="Other">Other</option>
                    </select>
                    <input type="date" id="inv-filter-from" class="form-input w-full md:w-auto">
                    <input type="date" id="inv-filter-to" class="form-input w-full md:w-auto">
                    <input type="text" id="inv-search" class="form-input w-full md:w-auto" placeholder="Search...">
                </div>
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Category</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="investment-tbody"></tbody>
                    <tfoot id="investment-tfoot"></tfoot>
                </table>
            </div>
        </div>
    `;
    document.getElementById('investment-form').addEventListener('submit', handleInvestmentSubmit);
    document.getElementById('inv-search').addEventListener('input', fillInvestmentsTable);
    document.getElementById('inv-filter-from').addEventListener('change', fillInvestmentsTable);
    document.getElementById('inv-filter-to').addEventListener('change', fillInvestmentsTable);
    document.getElementById('inv-filter-category').addEventListener('change', fillInvestmentsTable);
    fillInvestmentsTable();
}

function fillInvestmentsTable() {
    const tbody = document.getElementById('investment-tbody');
    const search = document.getElementById('inv-search').value.toLowerCase();
    const categoryFilter = document.getElementById('inv-filter-category').value;
    const fromDate = document.getElementById('inv-filter-from').value;
    const toDate = document.getElementById('inv-filter-to').value;
    let totalAmount = 0;
    const filteredInvestments = investments
        .filter(i => {
            const matchesSearch = i.notes.toLowerCase().includes(search);
            const matchesCategory = !categoryFilter || i.type === categoryFilter;
            const matchesDate = (!fromDate || i.date >= fromDate) && (!toDate || i.date <= toDate);
            return matchesSearch && matchesCategory && matchesDate;
        })
        .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (filteredInvestments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-gray-500">No investments found.</td></tr>`;
        document.getElementById('investment-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹0.00</td><td class="py-2 px-3 border-t-2"></td></tr>`;
        return;
    }

    const rows = filteredInvestments.map(i => {
        totalAmount += parseFloat(i.amount);
        return `<tr>
            <td class="py-2 px-3 border-b">${toYMD(i.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(i.type)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(i.notes)}</td>
            <td class="py-2 px-3 border-b">₹${parseFloat(i.amount).toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editInvestment('${i.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteInvestment('${i.id}')">Del</button></td>
        </tr>`;
    }).join('');
    tbody.innerHTML = rows;
    document.getElementById('investment-tfoot').innerHTML = `<tr class="font-bold"><td class="py-2 px-3 border-t-2" colspan="3">Grand Total</td><td class="py-2 px-3 border-t-2">₹${totalAmount.toFixed(2)}</td><td class="py-2 px-3 border-t-2"></td></tr>`;
}

function handleInvestmentSubmit(e) {
    e.preventDefault();
    const date = document.getElementById('inv-date').value;
    const type = document.getElementById('inv-type').value;
    const notes = document.getElementById('inv-notes').value;
    const amount = parseFloat(document.getElementById('inv-amount').value || 0);
    if (editingInvestmentId) {
        const investmentIndex = investments.findIndex(inv => inv.id === Number(editingInvestmentId));
        if (investmentIndex !== -1) {
            investments[investmentIndex] = { id: Number(editingInvestmentId), date, type, notes, amount };
            showToast('Investment updated!');
        }
        editingInvestmentId = null;
        document.getElementById('cancel-inv-btn').style.display = 'none';
    } else {
        investments.push({ id: uid(), date, type, notes, amount });
        showToast('Investment added!');
    }
    saveAll();
    fillInvestmentsTable();
    document.getElementById('investment-form').reset();
}

function editInvestment(id) {
    const investmentToEdit = investments.find(inv => inv.id === Number(id));
    if (!investmentToEdit) { showToast('Investment not found!'); return; }
    document.getElementById('inv-date').value = investmentToEdit.date;
    document.getElementById('inv-type').value = investmentToEdit.type;
    document.getElementById('inv-notes').value = investmentToEdit.notes;
    document.getElementById('inv-amount').value = investmentToEdit.amount;
    editingInvestmentId = id;
    document.getElementById('cancel-inv-btn').style.display = 'inline-block';
    showToast('Editing investment...');
}

function cancelEditInvestment() {
    editingInvestmentId = null;
    document.getElementById('investment-form').reset();
    document.getElementById('cancel-inv-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteInvestment(id) {
    if (confirm('Are you sure you want to delete this investment?')) {
        investments = investments.filter(inv => inv.id !== Number(id));
        saveAll();
        showToast('Investment deleted!');
        fillInvestmentsTable();
    }
}

// Reminders Tab
function renderReminders() {
    editingReminderId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Reminders</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Reminder</h3>
            <form id="reminder-form" class="space-y-2">
                <div><label class="text-sm">Date</label><input type="date" id="reminder-date" class="form-input" value="${todayYMD()}" required></div>
                <div><label class="text-sm">Title</label><input type="text" id="reminder-title" class="form-input" required></div>
                <div><label class="text-sm">Notes</label><textarea id="reminder-notes" class="form-textarea" required></textarea></div>
                <button type="submit" class="btn btn-primary">Save Reminder</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditReminder()" id="cancel-rem-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">All Reminders</h3>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Title</th><th class="py-2 px-3 border-b">Notes</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="reminders-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('reminder-form').addEventListener('submit', handleReminderSubmit);
    fillRemindersTable();
}

function handleReminderSubmit(e) {
    e.preventDefault();
    const newReminder = {
        id: editingReminderId || uid(),
        date: document.getElementById('reminder-date').value,
        title: document.getElementById('reminder-title').value,
        notes: document.getElementById('reminder-notes').value
    };
    if (editingReminderId) {
        reminders = reminders.map(r => r.id === Number(editingReminderId) ? newReminder : r);
        showToast('Reminder updated!');
    } else {
        reminders.push(newReminder);
        showToast('Reminder saved!');
    }
    editingReminderId = null;
    document.getElementById('cancel-rem-btn').style.display = 'none';
    saveAll();
    fillRemindersTable();
    document.getElementById('reminder-form').reset();
}

function fillRemindersTable() {
    const tbody = document.getElementById('reminders-tbody');
    const sortedReminders = [...reminders].sort((a, b) => new Date(a.date) - new Date(b.date));
    const rows = sortedReminders.map(r => `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(r.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(r.title)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(r.notes)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editReminder('${r.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteReminder('${r.id}')">Del</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="4" class="py-4 text-center text-gray-500">No reminders found.</td></tr>`;
}

function editReminder(id) {
    const reminderToEdit = reminders.find(r => r.id === Number(id));
    if (!reminderToEdit) { showToast('Reminder not found!'); return; }
    document.getElementById('reminder-date').value = reminderToEdit.date;
    document.getElementById('reminder-title').value = reminderToEdit.title;
    document.getElementById('reminder-notes').value = reminderToEdit.notes;
    editingReminderId = id;
    document.getElementById('cancel-rem-btn').style.display = 'inline-block';
    showToast('Editing reminder...');
}

function cancelEditReminder() {
    editingReminderId = null;
    document.getElementById('reminder-form').reset();
    document.getElementById('cancel-rem-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteReminder(id) {
    if (confirm('Are you sure you want to delete this reminder?')) {
        reminders = reminders.filter(r => r.id !== Number(id));
        saveAll();
        showToast('Reminder deleted!');
        fillRemindersTable();
    }
}

// Alerts Tab
function renderAlerts() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Alert Settings & Notifications</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Settings</h3>
            <div class="flex items-center space-x-4 mb-4">
                <label class="text-gray-700">Days before delivery to alert:</label>
                <input type="number" id="alert-days" class="form-input w-24" value="${alertSettings.days || 3}">
            </div>
            <button class="btn btn-primary" onclick="saveAlertSettings()">Save Settings</button>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Pending Delivery Alerts</h3>
            <div id="pending-alerts-list"></div>
        </div>
    `;
    fillPendingAlerts();
}

function saveAlertSettings() {
    const days = document.getElementById('alert-days').value;
    alertSettings.days = parseInt(days, 10);
    saveAll();
    showToast('Alert settings saved!');
    fillPendingAlerts();
}

function fillPendingAlerts() {
    const list = document.getElementById('pending-alerts-list');
    const days = alertSettings.days || 3;
    const now = new Date();
    const alerts = orders.filter(o => {
        const deliveryDate = new Date(o.deliveryDate);
        if (o.isComplete) return false;
        const diffTime = deliveryDate - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= days && diffDays > 0;
    });

    if (alerts.length === 0) {
        list.innerHTML = `<p class="text-gray-500">No pending delivery alerts.</p>`;
        return;
    }

    const html = alerts.map(o => `
        <div class="p-3 my-2 border rounded shadow-sm">
            <p class="font-semibold text-red-600">Reminder: Delivery due in ${Math.ceil((new Date(o.deliveryDate) - now) / (1000 * 60 * 60 * 24))} days!</p>
            <p><strong>Order No.:</strong> ${escapeHtml(o.orderNo)}</p>
            <p><strong>Customer:</strong> ${escapeHtml(o.customerName)} (${escapeHtml(o.mobile)})</p>
            <p><strong>Delivery Date:</strong> ${toYMD(o.deliveryDate)}</p>
        </div>
    `).join('');
    list.innerHTML = html;
}

// AI Suggestions Tab
function renderAISuggestions() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">AI Suggestions</h2>
        <div class="table-wrap p-4">
            <p class="text-lg mb-3">AI is analyzing your data to provide suggestions. This feature is coming soon...</p>
            <p class="text-gray-500">Possible suggestions could include:</p>
            <ul class="list-disc list-inside mt-2 text-gray-600">
                <li>Best-selling items or categories.</li>
                <li>Peak business hours or days.</li>
                <li>Customers due for follow-up or new orders.</li>
            </ul>
        </div>
    `;
}

// Customer Profiles
function renderCustomerProfiles() {
    const appContent = document.getElementById('app-content');
    const totalCustomers = Object.keys(customerData).length;
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Customer Profiles</h2>
        <div class="p-4 border rounded shadow-sm bg-blue-100 text-center mb-6">
            <h4 class="text-sm text-blue-700">Total Unique Customers</h4>
            <p class="text-2xl font-bold mt-1 text-blue-800">${totalCustomers}</p>
        </div>
        <div class="table-wrap p-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-xl font-semibold">All Customers</h3>
                <input type="text" id="customer-search" class="form-input w-48" placeholder="Search customers..." />
            </div>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Customer Name</th><th class="py-2 px-3 border-b">Mobile</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="customers-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('customer-search').addEventListener('input', fillCustomerProfiles);
    fillCustomerProfiles();
}

function fillCustomerProfiles() {
    const tbody = document.getElementById('customers-tbody');
    const searchValue = document.getElementById('customer-search').value.toLowerCase();
    const filteredCustomers = Object.values(customerData).filter(c => 
        c.name.toLowerCase().includes(searchValue) || c.mobile.includes(searchValue)
    ).sort((a,b) => a.name.localeCompare(b.name));

    if (filteredCustomers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" class="py-4 text-center text-gray-500">No customers found.</td></tr>`;
        return;
    }
    
    const rows = filteredCustomers.map(c => `
        <tr>
            <td class="py-2 px-3 border-b">${escapeHtml(c.name)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(c.mobile)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="viewCustomerHistory('${c.mobile}')">View History</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows;
}

function viewCustomerHistory(mobile) {
    const customer = customerData[mobile];
    if (!customer) { showToast('Customer not found!'); return; }
    
    const customerOrders = orders.filter(o => o.mobile === mobile).sort((a,b) => new Date(b.bookingDate) - new Date(a.bookingDate));
    const customerAlterations = alterations.filter(a => a.mobile === mobile).sort((a,b) => new Date(b.date) - new Date(a.date));

    const historyHtml = `
        <h3 class="text-xl font-semibold mb-2">Order History for ${escapeHtml(customer.name)}</h3>
        <p class="text-gray-600 mb-4">Mobile: ${escapeHtml(customer.mobile)}</p>
        
        <h4 class="font-semibold mb-2">Orders</h4>
        ${customerOrders.length > 0 ? `
        <div class="table-scroll mb-6">
            <table class="w-full text-left">
                <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Order No.</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Status</th></tr></thead>
                <tbody>
                    ${customerOrders.map(o => `
                    <tr>
                        <td class="py-2 px-3 border-b">${toYMD(o.bookingDate)}</td>
                        <td class="py-2 px-3 border-b">${escapeHtml(o.orderNo)}</td>
                        <td class="py-2 px-3 border-b">${escapeHtml(o.orderType)}</td>
                        <td class="py-2 px-3 border-b">₹${parseFloat(o.totalAmount || 0).toFixed(2)}</td>
                        <td class="py-2 px-3 border-b ${o.isComplete ? 'text-green-600' : 'text-red-600'}">${o.isComplete ? 'Completed' : 'Pending'}</td>
                    </tr>`).join('')}
                </tbody>
            </table>
        </div>
        ` : `<p class="text-gray-500">No orders found.</p>`}
        
        <h4 class="font-semibold mb-2">Alterations</h4>
        ${customerAlterations.length > 0 ? `
        <div class="table-scroll">
            <table class="w-full text-left">
                <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Item</th><th class="py-2 px-3 border-b">Details</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Status</th></tr></thead>
                <tbody>
                    ${customerAlterations.map(a => `
                    <tr>
                        <td class="py-2 px-3 border-b">${toYMD(a.date)}</td>
                        <td class="py-2 px-3 border-b">${escapeHtml(a.item)}</td>
                        <td class="py-2 px-3 border-b">${escapeHtml(a.notes)}</td>
                        <td class="py-2 px-3 border-b">₹${parseFloat(a.amount || 0).toFixed(2)}</td>
                        <td class="py-2 px-3 border-b ${a.isComplete ? 'text-green-600' : 'text-red-600'}">${a.isComplete ? 'Completed' : 'Pending'}</td>
                    </tr>`).join('')}
                </tbody>
            </table>
        </div>
        ` : `<p class="text-gray-500">No alterations found.</p>`}
    `;

    document.getElementById('app-content').innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Customer History</h2>
        <button class="btn small-btn ghost mb-4" onclick="renderCustomerProfiles()">Back to Profiles</button>
        <div class="table-wrap p-4">
            ${historyHtml}
        </div>
    `;
}

// Nap Book (Measurements)
function renderNapBook() {
    editingNapId = null;
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Nap Book (Measurements)</h2>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Measurement</h3>
            <form id="nap-form" class="space-y-2">
                <div><label class="text-sm">Customer Name</label><input type="text" id="nap-customer-name" class="form-input" required></div>
                <div><label class="text-sm">Mobile Number</label><input type="tel" id="nap-mobile" class="form-input" required></div>
                <div class="grid grid-cols-2 gap-4">
                    <div><label class="text-sm">Shoulder</label><input type="text" id="nap-shoulder" class="form-input"></div>
                    <div><label class="text-sm">Sleeve Length</label><input type="text" id="nap-sleeve" class="form-input"></div>
                    <div><label class="text-sm">Chest</label><input type="text" id="nap-chest" class="form-input"></div>
                    <div><label class="text-sm">Stomach</label><input type="text" id="nap-stomach" class="form-input"></div>
                    <div><label class="text-sm">Waist</label><input type="text" id="nap-waist" class="form-input"></div>
                    <div><label class="text-sm">Hips</label><input type="text" id="nap-hips" class="form-input"></div>
                    <div><label class="text-sm">Pant Length</label><input type="text" id="nap-pant-length" class="form-input"></div>
                    <div><label class="text-sm">Thigh</label><input type="text" id="nap-thigh" class="form-input"></div>
                </div>
                <div><label class="text-sm">Notes</label><textarea id="nap-notes" class="form-textarea"></textarea></div>
                <button type="submit" class="btn btn-primary">Save Measurement</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditNap()" id="cancel-nap-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">All Measurements</h3>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Customer Name</th><th class="py-2 px-3 border-b">Mobile</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="nap-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('nap-form').addEventListener('submit', handleNapSubmit);
    fillNapTable();
}

function handleNapSubmit(e) {
    e.preventDefault();
    const newNap = {
        id: editingNapId || uid(),
        customerName: document.getElementById('nap-customer-name').value,
        mobile: document.getElementById('nap-mobile').value,
        measurements: {
            shoulder: document.getElementById('nap-shoulder').value,
            sleeve: document.getElementById('nap-sleeve').value,
            chest: document.getElementById('nap-chest').value,
            stomach: document.getElementById('nap-stomach').value,
            waist: document.getElementById('nap-waist').value,
            hips: document.getElementById('nap-hips').value,
            pantLength: document.getElementById('nap-pant-length').value,
            thigh: document.getElementById('nap-thigh').value,
        },
        notes: document.getElementById('nap-notes').value
    };
    if (editingNapId) {
        napBookData = napBookData.map(n => n.id === Number(editingNapId) ? newNap : n);
        showToast('Measurement updated!');
    } else {
        napBookData.push(newNap);
        showToast('Measurement saved!');
    }
    editingNapId = null;
    document.getElementById('cancel-nap-btn').style.display = 'none';
    saveAll();
    fillNapTable();
    document.getElementById('nap-form').reset();
    const customer = { name: newNap.customerName, mobile: newNap.mobile };
    if (!customerData[newNap.mobile]) { customerData[newNap.mobile] = customer; saveAll(); }
}

function fillNapTable() {
    const tbody = document.getElementById('nap-tbody');
    const rows = napBookData.map(n => `
        <tr>
            <td class="py-2 px-3 border-b">${escapeHtml(n.customerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(n.mobile)}</td>
            <td class="py-2 px-3 border-b">
                <button class="small-btn ghost" onclick="editNap('${n.id}')">Edit</button>
                <button class="small-btn ghost" onclick="deleteNap('${n.id}')">Del</button>
                <button class="small-btn primary" onclick="viewMeasurements('${n.id}')">View</button>
            </td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="3" class="py-4 text-center text-gray-500">No measurements found.</td></tr>`;
}

function editNap(id) {
    const napToEdit = napBookData.find(n => n.id === Number(id));
    if (!napToEdit) { showToast('Measurement not found!'); return; }
    document.getElementById('nap-customer-name').value = napToEdit.customerName;
    document.getElementById('nap-mobile').value = napToEdit.mobile;
    document.getElementById('nap-shoulder').value = napToEdit.measurements.shoulder;
    document.getElementById('nap-sleeve').value = napToEdit.measurements.sleeve;
    document.getElementById('nap-chest').value = napToEdit.measurements.chest;
    document.getElementById('nap-stomach').value = napToEdit.measurements.stomach;
    document.getElementById('nap-waist').value = napToEdit.measurements.waist;
    document.getElementById('nap-hips').value = napToEdit.measurements.hips;
    document.getElementById('nap-pant-length').value = napToEdit.measurements.pantLength;
    document.getElementById('nap-thigh').value = napToEdit.measurements.thigh;
    document.getElementById('nap-notes').value = napToEdit.notes;
    editingNapId = id;
    document.getElementById('cancel-nap-btn').style.display = 'inline-block';
    showToast('Editing measurement...');
}

function cancelEditNap() {
    editingNapId = null;
    document.getElementById('nap-form').reset();
    document.getElementById('cancel-nap-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteNap(id) {
    if (confirm('Are you sure you want to delete this measurement?')) {
        napBookData = napBookData.filter(n => n.id !== Number(id));
        saveAll();
        showToast('Measurement deleted!');
        fillNapTable();
    }
}

function viewMeasurements(id) {
    const napToView = napBookData.find(n => n.id === Number(id));
    if (!napToView) { showToast('Measurement not found!'); return; }
    
    let detailsHtml = `
        <h3 class="text-xl font-semibold mb-2">Measurements for ${escapeHtml(napToView.customerName)}</h3>
        <p class="text-gray-600 mb-4">Mobile: ${escapeHtml(napToView.mobile)}</p>
        <div class="grid grid-cols-2 gap-4">
            <div><strong>Shoulder:</strong> ${escapeHtml(napToView.measurements.shoulder || 'N/A')}</div>
            <div><strong>Sleeve Length:</strong> ${escapeHtml(napToView.measurements.sleeve || 'N/A')}</div>
            <div><strong>Chest:</strong> ${escapeHtml(napToView.measurements.chest || 'N/A')}</div>
            <div><strong>Stomach:</strong> ${escapeHtml(napToView.measurements.stomach || 'N/A')}</div>
            <div><strong>Waist:</strong> ${escapeHtml(napToView.measurements.waist || 'N/A')}</div>
            <div><strong>Hips:</strong> ${escapeHtml(napToView.measurements.hips || 'N/A')}</div>
            <div><strong>Pant Length:</strong> ${escapeHtml(napToView.measurements.pantLength || 'N/A')}</div>
            <div><strong>Thigh:</strong> ${escapeHtml(napToView.measurements.thigh || 'N/A')}</div>
        </div>
        ${napToView.notes ? `<div class="mt-4"><p><strong>Notes:</strong> ${escapeHtml(napToView.notes)}</p></div>` : ''}
    `;

    document.getElementById('app-content').innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Nap Book (Measurements)</h2>
        <button class="btn small-btn ghost mb-4" onclick="renderNapBook()">Back to Measurements</button>
        <div class="table-wrap p-4">
            ${detailsHtml}
        </div>
    `;
}

// Worker Manager Tab
function renderWorkerManager() {
    editingProductionId = null;
    const appContent = document.getElementById('app-content');
    const totalProduction = workerProduction.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Shop Worker Management</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-blue-100"><h4 class="text-sm text-blue-700">Total Production</h4><p class="text-2xl font-bold mt-1 text-blue-800">₹${totalProduction.toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Production Entry</h3>
            <form id="production-form" class="space-y-2">
                <div><label class="text-sm">Date</label><input type="date" id="prod-date" class="form-input" value="${todayYMD()}" required></div>
                <div><label class="text-sm">Worker Name</label><input type="text" id="prod-worker-name" class="form-input" required></div>
                <div><label class="text-sm">Work Description</label><input type="text" id="prod-notes" class="form-input" placeholder="e.g., Pant stitch, Suit lining" required></div>
                <div><label class="text-sm">Amount (₹)</label><input type="number" id="prod-amount" class="form-input" required></div>
                <button type="submit" class="btn btn-primary">Save Production</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditProduction()" id="cancel-prod-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Worker Production History</h3>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Worker</th><th class="py-2 px-3 border-b">Description</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="production-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('production-form').addEventListener('submit', handleProductionSubmit);
    fillProductionTable();
}

function handleProductionSubmit(e) {
    e.preventDefault();
    const newProduction = {
        id: editingProductionId || uid(),
        date: document.getElementById('prod-date').value,
        workerName: document.getElementById('prod-worker-name').value,
        notes: document.getElementById('prod-notes').value,
        amount: parseFloat(document.getElementById('prod-amount').value || 0)
    };
    if (editingProductionId) {
        workerProduction = workerProduction.map(p => p.id === Number(editingProductionId) ? newProduction : p);
        showToast('Production entry updated!');
    } else {
        workerProduction.push(newProduction);
        showToast('Production entry saved!');
    }
    editingProductionId = null;
    document.getElementById('cancel-prod-btn').style.display = 'none';
    saveAll();
    fillProductionTable();
    document.getElementById('production-form').reset();
}

function fillProductionTable() {
    const tbody = document.getElementById('production-tbody');
    const sortedProduction = [...workerProduction].sort((a, b) => new Date(b.date) - new Date(a.date));
    const rows = sortedProduction.map(p => `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(p.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(p.workerName)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(p.notes)}</td>
            <td class="py-2 px-3 border-b">₹${p.amount.toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editProduction('${p.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteProduction('${p.id}')">Del</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="5" class="py-4 text-center text-gray-500">No production entries found.</td></tr>`;
}

function editProduction(id) {
    const productionToEdit = workerProduction.find(p => p.id === Number(id));
    if (!productionToEdit) { showToast('Production entry not found!'); return; }
    document.getElementById('prod-date').value = productionToEdit.date;
    document.getElementById('prod-worker-name').value = productionToEdit.workerName;
    document.getElementById('prod-notes').value = productionToEdit.notes;
    document.getElementById('prod-amount').value = productionToEdit.amount;
    editingProductionId = id;
    document.getElementById('cancel-prod-btn').style.display = 'inline-block';
    showToast('Editing production entry...');
}

function cancelEditProduction() {
    editingProductionId = null;
    document.getElementById('production-form').reset();
    document.getElementById('cancel-prod-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteProduction(id) {
    if (confirm('Are you sure you want to delete this production entry?')) {
        workerProduction = workerProduction.filter(p => p.id !== Number(id));
        saveAll();
        showToast('Production entry deleted!');
        fillProductionTable();
    }
}

// Market Estimator Tab
function renderMarketEstimator() {
    editingEstimatorId = null;
    const appContent = document.getElementById('app-content');
    const totalMarketValue = marketItems.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Market Budget Estimator</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-center mb-6">
            <div class="p-4 border rounded shadow-sm bg-green-100"><h4 class="text-sm text-green-700">Total Budget Value</h4><p class="text-2xl font-bold mt-1 text-green-800">₹${totalMarketValue.toFixed(2)}</p></div>
        </div>
        <div class="table-wrap p-4 mb-4">
            <h3 class="text-xl font-semibold mb-3">Add/Edit Market Item</h3>
            <form id="market-form" class="space-y-2">
                <div><label class="text-sm">Date</label><input type="date" id="market-date" class="form-input" value="${todayYMD()}" required></div>
                <div><label class="text-sm">Item Name</label><input type="text" id="market-item-name" class="form-input" required></div>
                <div><label class="text-sm">Estimated Amount (₹)</label><input type="number" id="market-amount" class="form-input" required></div>
                <button type="submit" class="btn btn-primary">Save Item</button>
                <button type="button" class="btn small-btn ghost" onclick="cancelEditMarket()" id="cancel-market-btn" style="display:none;">Cancel</button>
            </form>
        </div>
        <div class="table-wrap p-4">
            <h3 class="text-xl font-semibold mb-3">Market Items List</h3>
            <div class="table-scroll">
                <table class="w-full text-left">
                    <thead><tr><th class="py-2 px-3 border-b">Date</th><th class="py-2 px-3 border-b">Item Name</th><th class="py-2 px-3 border-b">Amount</th><th class="py-2 px-3 border-b">Actions</th></tr></thead>
                    <tbody id="market-tbody"></tbody>
                </table>
            </div>
        </div>
    `;
    document.getElementById('market-form').addEventListener('submit', handleMarketSubmit);
    fillMarketTable();
}

function handleMarketSubmit(e) {
    e.preventDefault();
    const newMarketItem = {
        id: editingEstimatorId || uid(),
        date: document.getElementById('market-date').value,
        itemName: document.getElementById('market-item-name').value,
        amount: parseFloat(document.getElementById('market-amount').value || 0)
    };
    if (editingEstimatorId) {
        marketItems = marketItems.map(m => m.id === Number(editingEstimatorId) ? newMarketItem : m);
        showToast('Market item updated!');
    } else {
        marketItems.push(newMarketItem);
        showToast('Market item saved!');
    }
    editingEstimatorId = null;
    document.getElementById('cancel-market-btn').style.display = 'none';
    saveAll();
    fillMarketTable();
    document.getElementById('market-form').reset();
}

function fillMarketTable() {
    const tbody = document.getElementById('market-tbody');
    const sortedItems = [...marketItems].sort((a, b) => new Date(b.date) - new Date(a.date));
    const rows = sortedItems.map(m => `
        <tr>
            <td class="py-2 px-3 border-b">${toYMD(m.date)}</td>
            <td class="py-2 px-3 border-b">${escapeHtml(m.itemName)}</td>
            <td class="py-2 px-3 border-b">₹${m.amount.toFixed(2)}</td>
            <td class="py-2 px-3 border-b"><button class="small-btn ghost" onclick="editMarketItem('${m.id}')">Edit</button> <button class="small-btn ghost" onclick="deleteMarketItem('${m.id}')">Del</button></td>
        </tr>
    `).join('');
    tbody.innerHTML = rows || `<tr><td colspan="4" class="py-4 text-center text-gray-500">No market items found.</td></tr>`;
}

function editMarketItem(id) {
    const marketItemToEdit = marketItems.find(m => m.id === Number(id));
    if (!marketItemToEdit) { showToast('Market item not found!'); return; }
    document.getElementById('market-date').value = marketItemToEdit.date;
    document.getElementById('market-item-name').value = marketItemToEdit.itemName;
    document.getElementById('market-amount').value = marketItemToEdit.amount;
    editingEstimatorId = id;
    document.getElementById('cancel-market-btn').style.display = 'inline-block';
    showToast('Editing market item...');
}

function cancelEditMarket() {
    editingEstimatorId = null;
    document.getElementById('market-form').reset();
    document.getElementById('cancel-market-btn').style.display = 'none';
    showToast('Edit cancelled.');
}

function deleteMarketItem(id) {
    if (confirm('Are you sure you want to delete this market item?')) {
        marketItems = marketItems.filter(m => m.id !== Number(id));
        saveAll();
        showToast('Market item deleted!');
        fillMarketTable();
    }
}

// Backup/Restore Tab
function renderBackupRestore() {
    const appContent = document.getElementById('app-content');
    appContent.innerHTML = `
        <h2 class="text-2xl font-bold mb-4">Backup & Restore</h2>
        <div class="table-wrap p-4 space-y-4">
            <div>
                <h3 class="text-xl font-semibold mb-2">Backup Data</h3>
                <p class="text-gray-700">Download your data as a JSON file to create a backup.</p>
                <button class="btn btn-primary mt-2" onclick="downloadBackup()">Download Backup</button>
            </div>
            <div>
                <h3 class="text-xl font-semibold mb-2">Restore Data</h3>
                <p class="text-gray-700">Upload a backup file to restore your data. <span class="text-red-500 font-bold">This will overwrite your current data.</span></p>
                <input type="file" id="restore-file" accept=".json" class="mt-2" />
                <button class="btn btn-primary mt-2" onclick="restoreBackup()">Restore Data</button>
            </div>
        </div>
    `;
}

function downloadBackup() {
    const data = localStorage.getItem('ns_app_data');
    if (!data) {
        showToast('No data to backup!');
        return;
    }
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ns_app_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup downloaded successfully!');
}

function restoreBackup() {
    const fileInput = document.getElementById('restore-file');
    const file = fileInput.files[0];
    if (!file) {
        showToast('Please select a file to restore.');
        return;
    }
    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const data = JSON.parse(event.target.result);
            // Basic validation to ensure it's the correct data structure
            if (data.orders && data.customerData) {
                localStorage.setItem('ns_app_data', event.target.result);
                loadAll();
                showToast('Data restored successfully! Please refresh the page.');
            } else {
                showToast('Invalid backup file format.');
            }
        } catch (e) {
            showToast('Failed to read file. It might be corrupted or not a valid JSON file.');
            console.error(e);
        }
    };
    reader.readAsText(file);
}

// Tab switching logic
const tabs = {
    'dashboard': renderDashboard,
    'orders': renderOrdersTable,
    'new-order': renderNewOrderForm,
    'alterations': renderAlterationsForm,
    'payments': renderPayments,
    'reminders': renderReminders,
    'alerts': renderAlerts,
    'ai-suggestions': renderAISuggestions,
    'customer-profiles': renderCustomerProfiles,
    'nap-book': renderNapBook,
    'worker-manager': renderWorkerManager,
    'market-estimator': renderMarketEstimator,
    'backup-restore': renderBackupRestore,
};

let activeTab = 'dashboard';

document.getElementById('nav-header').addEventListener('click', (event) => {
    const tab = event.target.closest('.nav-tab');
    if (tab) {
        const tabId = tab.dataset.tab;
        if (tabId && tabs[tabId]) {
            document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeTab = tabId;
            tabs[activeTab]();
        }
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadAll();
    tabs[activeTab]();
});