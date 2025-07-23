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

    // 获取电表总数
    $.ajax({
        url: '/api/meters/count',
        method: 'GET',
        success: function(count) {
            $('#totalMeters').text(count);
        }
    });
}

// 初始化客户管理表格
function initializeCustomersTable() {
    customersTable = $('#customersTable').DataTable({
        language: {
            url: '/admin/js/Chinese.json'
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
            url: '/admin/js/Chinese.json'
        },
        columns: [
            { data: 'meterCode' },
            { data: 'customerCode' },
            { data: 'customerName' },
            { 
                data: 'installationDate',
                render: function(data) {
                    return data ? new Date(data).toLocaleString() : '';
                }
            },
            { 
                data: 'multiplier',
                render: function(data) {
                    return data ? data.toFixed(2) : '0.00';
                }
            },
            { 
                data: 'currentReading',
                render: function(data) {
                    return data ? data.toFixed(2) : '0.00';
                }
            },
            {
                data: null,
                render: function(data) {
                    return `
                        <button class="btn btn-sm btn-info" onclick="editMeter(${data.meterId})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="deleteMeter(${data.meterId})">
                            <i class="fas fa-trash"></i>
                        </button>
                    `;
                }
            }
        ]
    });
    
    // 加载电表数据
    loadMeters();
    
    // 绑定保存按钮事件
    $('#saveMeter').off('click').on('click', saveMeter);
}

// 加载电表数据
function loadMeters() {
    $.ajax({
        url: '/api/meters',
        method: 'GET',
        success: function(data) {
            metersTable.clear().rows.add(data).draw();
        },
        error: function() {
            showAlert('加载电表数据失败', 'danger');
        }
    });
}

// 加载客户列表
function loadCustomerList() {
    $.ajax({
        url: '/api/customers',
        method: 'GET',
        success: function(data) {
            const select = $('#customerId');
            select.empty();
            select.append('<option value="">请选择客户</option>');
            data.forEach(function(customer) {
                select.append(`<option value="${customer.customerId}">${customer.customerCode} - ${customer.customerName}</option>`);
            });
        },
        error: function() {
            showAlert('加载客户列表失败', 'danger');
        }
    });
}

// 打开电表模态框
function openMeterModal(meterId = null) {
    const modal = $('#meterModal');
    const form = $('#meterForm')[0];
    form.reset();
    $('#meterId').val('');
    
    // 加载客户列表
    loadCustomerList();
    
    if (meterId) {
        // 编辑模式
        $.ajax({
            url: `/api/meters/${meterId}`,
            method: 'GET',
            success: function(data) {
                $('#meterId').val(data.meterId);
                $('#meterCode').val(data.meterCode);
                $('#customerId').val(data.customerId);
                $('#installationDate').val(data.installationDate ? new Date(data.installationDate).toISOString().slice(0, 16) : '');
                $('#multiplier').val(data.multiplier);
                $('#currentReading').val(data.currentReading);
                modal.modal('show');
            },
            error: function() {
                showAlert('加载电表数据失败', 'danger');
            }
        });
    } else {
        // 新增模式
        modal.modal('show');
    }
}

// 保存电表
function saveMeter() {
    const meterId = $('#meterId').val();
    const data = {
        meterCode: $('#meterCode').val(),
        customerId: $('#customerId').val(),
        installationDate: new Date($('#installationDate').val()).toISOString(),
        multiplier: parseFloat($('#multiplier').val()),
        currentReading: parseFloat($('#currentReading').val())
    };
    
    if (meterId) {
        // 更新
        $.ajax({
            url: `/api/meters/${meterId}`,
            method: 'PUT',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function() {
                showAlert('保存成功', 'success');
                $('#meterModal').modal('hide');
                loadMeters();
            },
            error: function(xhr) {
                let message = '保存失败';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    message += ': ' + xhr.responseJSON.message;
                }
                showAlert(message, 'danger');
            }
        });
    } else {
        // 新增
        $.ajax({
            url: '/api/meters',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(data),
            success: function() {
                showAlert('添加成功', 'success');
                $('#meterModal').modal('hide');
                loadMeters();
            },
            error: function(xhr) {
                let message = '添加失败';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    message += ': ' + xhr.responseJSON.message;
                }
                showAlert(message, 'danger');
            }
        });
    }
}

// 编辑电表
function editMeter(meterId) {
    openMeterModal(meterId);
}

// 删除电表
function deleteMeter(meterId) {
    if (confirm('确定要删除这个电表吗？')) {
        $.ajax({
            url: `/api/meters/${meterId}`,
            method: 'DELETE',
            success: function() {
                showAlert('删除成功', 'success');
                loadMeters();
            },
            error: function() {
                showAlert('删除失败', 'danger');
            }
        });
    }
}

// 初始化抄表任务表格
function initializeTasksTable() {
    tasksTable = $('#tasksTable').DataTable({
        language: {
            url: '/admin/js/Chinese.json'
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
            url: '/admin/js/Chinese.json'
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

// 初始化电价设置页面
function initializePricing() {
    // 加载当前电价
    loadCurrentPrices();
    
    // 初始化价格历史表格
    priceHistoryTable = $('#priceHistoryTable').DataTable({
        language: {
            url: '/admin/js/Chinese.json'
        },
        order: [[0, 'desc']]
    });
    
    // 加载价格历史
    loadPriceHistory();
    
    // 绑定事件
    bindPricingEvents();
}

// 加载当前电价
function loadCurrentPrices() {
    $.ajax({
        url: '/api/electricity-price/current',
        method: 'GET',
        success: function(data) {
            if (data) {
                $('#residentialPriceDisplay').text(data.residentialPrice ? data.residentialPrice.toFixed(2) : '0.00');
                $('#commercialPriceDisplay').text(data.commercialPrice ? data.commercialPrice.toFixed(2) : '0.00');
            }
        },
        error: function() {
            showAlert('加载当前电价失败', 'danger');
        }
    });
}

// 加载价格历史
function loadPriceHistory() {
    $.ajax({
        url: '/api/electricity-price/history',
        method: 'GET',
        success: function(data) {
            priceHistoryTable.clear();
            
            // 按客户类型分组存储上一次的价格
            let priceMap = {
                'RESIDENTIAL': [],
                'COMMERCIAL': []
            };
            
            // 首先将数据按类型分组
            data.forEach(function(item) {
                priceMap[item.customerType].push(item);
            });
            
            // 处理每种类型的价格历史
            for (let type in priceMap) {
                let prices = priceMap[type];
                // 按日期降序排序
                prices.sort((a, b) => new Date(b.effectiveDate) - new Date(a.effectiveDate));
                
                // 处理每条记录
                for (let i = 0; i < prices.length; i++) {
                    let item = prices[i];
                    let previousPrice = i < prices.length - 1 ? prices[i + 1].unitPrice : null;
                    
                    priceHistoryTable.row.add([
                        item.effectiveDate,
                        item.customerType === 'RESIDENTIAL' ? '居民用电' : '商业用电',
                        previousPrice ? previousPrice.toFixed(2) : '-',
                        item.unitPrice.toFixed(2),
                        '-' // 操作人（如需可扩展）
                    ]);
                }
            }
            
            // 重新按日期降序排序整个表格
            priceHistoryTable.order([0, 'desc']).draw();
        },
        error: function() {
            showAlert('加载价格历史失败', 'danger');
        }
    });
}

// 绑定电价设置相关事件
function bindPricingEvents() {
    // 保存电价
    $('#savePrice').off('click').on('click', function() {
        const type = $('#priceType').val();
        const price = type === 'RESIDENTIAL' ? 
            $('#residentialPrice').val() : 
            $('#commercialPrice').val();
            
        if (!price || isNaN(price) || price <= 0) {
            showAlert('请输入有效的电价', 'danger');
            return;
        }

        $.ajax({
            url: '/api/electricity-price',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                customerType: type,
                unitPrice: parseFloat(price),
                effectiveDate: new Date().toISOString().split('T')[0]
            }),
            success: function(response) {
                showAlert('电价修改成功', 'success');
                $('#priceModal').modal('hide');
                
                // 清空输入框
                $('#residentialPrice').val('');
                $('#commercialPrice').val('');
                
                // 立即刷新显示
                setTimeout(function() {
                    loadCurrentPrices();
                    loadPriceHistory();
                }, 100);
            },
            error: function(xhr) {
                let errorMessage = '电价修改失败';
                if (xhr.responseJSON && xhr.responseJSON.message) {
                    errorMessage += ': ' + xhr.responseJSON.message;
                }
                showAlert(errorMessage, 'danger');
            }
        });
    });
}

// 打开电价设置模态框
function openPriceModal(type) {
    $('#priceType').val(type);
    $('#residentialPrice').val('');
    $('#commercialPrice').val('');
    
    if (type === 'RESIDENTIAL') {
        $('#residentialPrice').closest('.form-group').show();
        $('#commercialPrice').closest('.form-group').hide();
    } else {
        $('#residentialPrice').closest('.form-group').hide();
        $('#commercialPrice').closest('.form-group').show();
    }
    
    $('#priceModal').modal('show');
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
    
    // 查找插入位置
    let container = document.querySelector('.page-header');
    if (!container) {
        // 如果找不到 page-header，则插入到内容区域的开头
        container = document.querySelector('#content');
        if (container) {
            container.insertAdjacentHTML('afterbegin', alertHtml);
        }
    } else {
        container.insertAdjacentHTML('afterend', alertHtml);
    }
    
    // 自动关闭
    if (type === 'success' || type === 'info') {
        setTimeout(() => {
            const alert = document.querySelector('.alert');
            if (alert) {
                alert.remove();
            }
        }, 3000);
    }
}

function initializeCharts() {
    // 空实现，防止JS报错
} 

function loadRecentReadings() {
    // 空实现，防止JS报错
} 