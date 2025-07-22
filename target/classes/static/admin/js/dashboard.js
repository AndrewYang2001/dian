// 全局变量
let customersTable, metersTable, tasksTable, readingsTable, priceHistoryTable;
let customerTypeChart, monthlyConsumptionChart;

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 初始化侧边栏
    initializeSidebar();
    
    // 加载默认页面（仪表板）
    loadPage('dashboard');
    
    // 初始化退出按钮
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// 初始化侧边栏
function initializeSidebar() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            // 移除所有活动状态
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            
            // 添加活动状态到当前链接
            this.classList.add('active');
            
            // 加载对应页面
            const page = this.getAttribute('data-page');
            loadPage(page);
        });
    });
}

// 加载页面内容
function loadPage(page) {
    fetch(`/admin/templates/${page}.html`)
        .then(response => response.text())
        .then(html => {
            document.getElementById('content').innerHTML = html;
            
            // 根据页面类型初始化不同功能
            switch(page) {
                case 'dashboard':
                    initializeDashboard();
                    break;
                case 'customers':
                    initializeCustomersTable();
                    break;
                case 'meters':
                    initializeMetersTable();
                    break;
                case 'reading-tasks':
                    initializeTasksTable();
                    break;
                case 'meter-reading':
                    initializeReadingsTable();
                    break;
                case 'pricing':
                    initializePricing();
                    break;
            }
        })
        .catch(error => {
            console.error('加载页面失败：', error);
            showAlert('加载页面失败，请稍后重试！', 'danger');
        });
}

// 初始化仪表板
function initializeDashboard() {
    // 加载统计数据
    loadDashboardStats();
    
    // 初始化图表
    initializeCharts();
    
    // 加载最近抄表记录
    loadRecentReadings();
}

// 加载仪表盘统计数据
function loadDashboardStats() {
    // 获取客户总数
    $.ajax({
        url: '/api/customers/count',
        method: 'GET',
        success: function(count) {
            $('#totalCustomers').text(count);
        }
    });
    // 你可以在这里继续加载其他统计数据
}

// 初始化客户管理表格
function initializeCustomersTable() {
    customersTable = $('#customersTable').DataTable({
        language: {
            url: '//cdn.datatables.net/plug-ins/1.10.24/i18n/Chinese.json'
        },
        columns: [
            { data: 'customerNo' },
            { data: 'customerName' },
            { data: 'address' },
            { data: 'phone' },
            { data: 'electricityType' },
            {
                data: null,
                render: function(data, type, row) {
                    return `
                        <button class="btn btn-sm btn-info btn-action" onclick="editCustomer('${row.customerNo}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger btn-action" onclick="deleteCustomer('${row.customerNo}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    `;
                }
            }
        ]
    });
    
    // 加载客户数据
    loadCustomers();
}

// 加载客户数据
function loadCustomers() {
    $.ajax({
        url: '/api/customers',
        method: 'GET',
        success: function(data) {
            // 适配DataTables字段
            const customers = data.map(item => ({
                customerNo: item.customerCode,
                customerName: item.customerName,
                address: item.address,
                phone: item.phone,
                electricityType: item.customerType === 'RESIDENTIAL' ? '居民用电' : '商业用电'
            }));
            customersTable.clear().rows.add(customers).draw();
        },
        error: function() {
            showAlert('加载客户数据失败，请稍后重试！', 'danger');
        }
    });
}

// 加载客户数据到表单（编辑）
function loadCustomerData(customerNo) {
    $.ajax({
        url: '/api/customers',
        method: 'GET',
        success: function(data) {
            const customer = data.find(item => item.customerCode == customerNo);
            if (customer) {
                $('#customerNo').val(customer.customerCode).prop('disabled', true);
                $('#customerName').val(customer.customerName);
                $('#address').val(customer.address);
                $('#phone').val(customer.phone);
                $('#electricityType').val(customer.customerType);
                $('#customerModal').data('edit-id', customer.customerId);
            }
        }
    });
}

// 编辑客户按钮
function editCustomer(customerNo) {
    openCustomerModal(customerNo);
}

// 删除客户按钮
function deleteCustomer(customerNo) {
    if (!confirm('确定要删除该客户吗？')) return;
    // 先查出customerId
    $.ajax({
        url: '/api/customers',
        method: 'GET',
        success: function(data) {
            const customer = data.find(item => item.customerCode == customerNo);
            if (customer) {
                $.ajax({
                    url: '/api/customers/' + customer.customerId,
                    method: 'DELETE',
                    success: function() {
                        showAlert('删除成功', 'success');
                        loadCustomers();
                    },
                    error: function() {
                        showAlert('删除失败', 'danger');
                    }
                });
            }
        }
    });
}

// 保存客户（新增/编辑）
$(document).on('click', '#saveCustomer', function() {
    const customerId = $('#customerModal').data('edit-id');
    const customer = {
        customerCode: Number($('#customerNo').val()),
        customerName: $('#customerName').val(),
        address: $('#address').val(),
        phone: $('#phone').val(),
        customerType: $('#electricityType').val()
    };
    let method, url;
    if (customerId) {
        method = 'PUT';
        url = '/api/customers/' + customerId;
    } else {
        method = 'POST';
        url = '/api/customers';
    }
    $.ajax({
        url: url,
        method: method,
        contentType: 'application/json',
        data: JSON.stringify(customer),
        success: function() {
            showAlert('保存成功', 'success');
            $('#customerModal').modal('hide');
            loadCustomers();
            $('#customerModal').removeData('edit-id');
            $('#customerNo').prop('disabled', false);
        },
        error: function() {
            showAlert('保存失败', 'danger');
        }
    });
});

// 打开新增客户时，确保户号可编辑
$(document).on('click', '.btn-primary[onclick="openCustomerModal()"]', function() {
    $('#customerNo').prop('disabled', false);
    $('#customerModal').removeData('edit-id');
});

// 初始化电表管理表格
function initializeMetersTable() {
    metersTable = $('#metersTable').DataTable({
        language: {
            url: '//cdn.datatables.net/plug-ins/1.10.24/i18n/Chinese.json'
        },
        columns: [
            { data: 'meterNo' },
            { data: 'customerNo' },
            { data: 'model' },
            { data: 'installationDate' },
            { data: 'multiplier' },
            { data: 'currentReading' },
            {
                data: null,
                render: function(data, type, row) {
                    return `
                        <button class="btn btn-sm btn-info btn-action" onclick="editMeter('${row.meterNo}')">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger btn-action" onclick="deleteMeter('${row.meterNo}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    `;
                }
            }
        ]
    });
    
    // 加载电表数据
    loadMeters();
}

// 初始化抄表任务表格
function initializeTasksTable() {
    tasksTable = $('#tasksTable').DataTable({
        language: {
            url: '//cdn.datatables.net/plug-ins/1.10.24/i18n/Chinese.json'
        },
        columns: [
            { data: 'taskId' },
            { data: 'customerNo' },
            { data: 'customerName' },
            { data: 'meterNo' },
            { data: 'lastReadingDate' },
            { data: 'status' },
            {
                data: null,
                render: function(data, type, row) {
                    return `
                        <button class="btn btn-sm btn-primary btn-action" onclick="startReading('${row.taskId}')">
                            <i class="fas fa-clipboard-check"></i> 开始抄表
                        </button>
                    `;
                }
            }
        ]
    });
    
    // 加载任务数据
    loadTasks();
}

// 初始化抄表记录表格
function initializeReadingsTable() {
    readingsTable = $('#readingsTable').DataTable({
        language: {
            url: '//cdn.datatables.net/plug-ins/1.10.24/i18n/Chinese.json'
        },
        columns: [
            { data: 'readingId' },
            { data: 'meterNo' },
            { data: 'customerInfo' },
            { data: 'lastReading' },
            { data: 'currentReading' },
            { data: 'consumption' },
            { data: 'readingDate' },
            {
                data: null,
                render: function(data, type, row) {
                    return `
                        <button class="btn btn-sm btn-info btn-action" onclick="viewReadingDetails('${row.readingId}')">
                            <i class="fas fa-eye"></i>
                        </button>
                    `;
                }
            }
        ]
    });
    
    // 加载抄表记录
    loadReadings();
}

// 初始化电价设置
function initializePricing() {
    // 加载当前电价
    loadCurrentPrices();
    
    // 初始化价格历史表格
    priceHistoryTable = $('#priceHistoryTable').DataTable({
        language: {
            url: '//cdn.datatables.net/plug-ins/1.10.24/i18n/Chinese.json'
        },
        order: [[0, 'desc']]
    });
    
    // 加载价格历史
    loadPriceHistory();
}

// 打开客户模态框
function openCustomerModal(customerNo = null) {
    const modal = $('#customerModal');
    if (customerNo) {
        // 编辑模式 - 加载客户数据
        loadCustomerData(customerNo);
    } else {
        // 新增模式 - 清空表单
        modal.find('form')[0].reset();
    }
    modal.modal('show');
}

// 打开电表模态框
function openMeterModal(meterNo = null) {
    const modal = $('#meterModal');
    if (meterNo) {
        // 编辑模式 - 加载电表数据
        loadMeterData(meterNo);
    } else {
        // 新增模式 - 清空表单
        modal.find('form')[0].reset();
        // 加载客户列表
        loadCustomerList();
    }
    modal.modal('show');
}

// 打开抄表录入模态框
function openReadingModal(taskId = null) {
    const modal = $('#readingModal');
    if (taskId) {
        // 从任务加载 - 加载任务数据
        loadTaskData(taskId);
    } else {
        // 新增模式 - 清空表单
        modal.find('form')[0].reset();
        // 加载电表列表
        loadMeterList();
    }
    modal.modal('show');
}

// 打开电价设置模态框
function openPriceModal(type) {
    const modal = $('#priceModal');
    const title = type === 'RESIDENTIAL' ? '居民用电价格' : '商业用电价格';
    modal.find('.modal-title').text(`修改${title}`);
    modal.find('#priceType').val(type);
    modal.modal('show');
}

// 退出登录
function logout() {
    if (confirm('确定要退出登录吗？')) {
        // 清除本地存储的用户信息
        localStorage.clear();
        // 跳转到登录页面
        window.location.href = '/login.html';
    }
}

// 显示提示信息
function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="close" data-dismiss="alert">
                <span>&times;</span>
            </button>
        </div>
    `;
    
    // 移除现有的提示
    document.querySelectorAll('.alert').forEach(alert => alert.remove());
    
    // 添加新提示
    document.querySelector('.page-header').insertAdjacentHTML('afterend', alertHtml);
    
    // 自动关闭
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            document.querySelector('.alert').remove();
        }, 3000);
    }
}

// 这里添加其他辅助函数...
// 例如：loadCustomers(), loadMeters(), loadTasks() 等
// 这些函数将通过API调用后端获取数据 