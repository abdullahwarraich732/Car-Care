// app.js - UPDATED FOR DYNAMIC TIME SLOTS AND BAY CAPACITY MANAGEMENT

// --- 1. DATA INITIALIZATION & LOCAL STORAGE ---

const DEFAULT_CATEGORIES = [
    { id: 'C1', name: 'Exterior Care', icon: 'bi-paint-bucket', description: 'Deep cleaning and protection for the vehicle exterior.' },
    { id: 'C2', name: 'Interior Care', icon: 'bi-trash', description: 'Sanitization and detailing of the interior cabin.' },
    { id: 'C3', name: 'Ceramic Coating', icon: 'bi-gem', description: 'Long-lasting paint protection and gloss.' },
    { id: 'C4', name: 'Car Wash Packages', icon: 'bi-car-wash', description: 'Quick and thorough car washing services.' },
];

const DEFAULT_SERVICES = [
    { id: 'S1', categoryId: 'C4', name: 'Standard Wash', description: 'Exterior wash and tire shine.', price: 25.00, duration: 45, icon: 'bi-water' },
    { id: 'S2', categoryId: 'C1', name: 'Full Exterior Detail', description: 'Wash, polish, wax, and trim restoration.', price: 150.00, duration: 150, icon: 'bi-brightness-high' },
    { id: 'S3', categoryId: 'C2', name: 'Full Interior Detail', description: 'Vacuum, steam clean, leather/fabric treatment.', price: 120.00, duration: 120, icon: 'bi-door-open' },
    { id: 'S4', categoryId: 'C3', name: '1-Year Ceramic Coat', description: 'Single-layer ceramic coating with warranty.', price: 500.00, duration: 240, icon: 'bi-shield-check' },
    { id: 'S5', categoryId: 'C4', name: 'Premium Wash', description: 'Standard Wash + Interior vacuum.', price: 40.00, duration: 60, icon: 'bi-star' },
];

const DEFAULT_ADDONS = [
    { id: 'A1', name: 'Engine Bay Cleaning', description: 'Safely degrease and dress the engine bay.', extraPrice: 50.00, extraTime: 30 },
    { id: 'A2', name: 'Headlight Restoration', description: 'Restore foggy headlights to like-new clarity.', extraPrice: 60.00, extraTime: 45 },
    { id: 'A3', name: 'A/C Vent Sanitization', description: 'Eliminate odors and bacteria from A/C system.', extraPrice: 30.00, extraTime: 15 },
    { id: 'A4', name: 'Leather Conditioning', description: 'Deep conditioning for all leather surfaces.', extraPrice: 40.00, extraTime: 20 },
];

const DEFAULT_STAFF = [
    { id: 'ST1', name: 'Alex Johnson', role: 'Detailer', phone: '555-0101' },
    { id: 'ST2', name: 'Maria Rodriguez', role: 'Washer', phone: '555-0102' },
    { id: 'ST3', name: 'Chris Lee', role: 'Mechanic', phone: '555-0103' },
];

// Admin Defined Available Slots (9 AM to 5 PM, hourly)
const DEFAULT_SLOTS = [
    '09:00', '10:00', '11:00', '12:00', 
    '13:00', '14:00', '15:00', '16:00', '17:00'
];

// CONFIGURATION: Define max capacity (bays) for specific service categories
const BAY_CAPACITY_CONFIG = {
    'C4': 4, // Car Wash Packages category gets 4 simultaneous slots (Bays)
    'default': 1 // All other categories get 1 slot (Dedicated bay/single service spot)
};


let bookings = JSON.parse(localStorage.getItem('bookings')) || [];
let users = JSON.parse(localStorage.getItem('users')) || [{ id: 'U1', name: 'Test Customer', email: 'user@test.com', password: 'password', phone: '123-456-7890' }];
let services = JSON.parse(localStorage.getItem('services')) || DEFAULT_SERVICES;
let categories = JSON.parse(localStorage.getItem('categories')) || DEFAULT_CATEGORIES;
let addons = JSON.parse(localStorage.getItem('addons')) || DEFAULT_ADDONS;
let staff = JSON.parse(localStorage.getItem('staff')) || DEFAULT_STAFF;
let availableSlots = JSON.parse(localStorage.getItem('availableSlots')) || DEFAULT_SLOTS;
let loggedInUser = JSON.parse(localStorage.getItem('loggedInUser')) || null;
let nextBookingId = bookings.length > 0 ? Math.max(...bookings.map(b => parseInt(b.id.replace('B', '')))) + 1 : 1;
let nextUserId = users.length > 0 ? Math.max(...users.map(u => parseInt(u.id.replace('U', '')))) + 1 : 2;

// Save all data to localStorage
const saveData = () => {
    localStorage.setItem('bookings', JSON.stringify(bookings));
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('services', JSON.stringify(services));
    localStorage.setItem('categories', JSON.stringify(categories));
    localStorage.setItem('addons', JSON.stringify(addons));
    localStorage.setItem('staff', JSON.stringify(staff));
    localStorage.setItem('availableSlots', JSON.stringify(availableSlots));
    localStorage.setItem('loggedInUser', JSON.stringify(loggedInUser));
};

// --- 2. UTILITY FUNCTIONS ---

const getBookingStatusBadge = (status) => {
    let color = '';
    switch (status) {
        case 'Pending': color = 'warning'; break;
        case 'Accepted': color = 'primary'; break;
        case 'Car Received': color = 'info'; break;
        case 'Detailing in Process': color = 'secondary'; break;
        case 'Completed': color = 'success'; break;
        case 'Ready for Pickup': color = 'danger'; break;
        default: color = 'light';
    }
    return `<span class="badge bg-${color}">${status}</span>`;
};

const showToast = (message, isError = false) => {
    const toastElement = document.getElementById('liveToast');
    if (!toastElement) return; // Only run on index.html

    const header = toastElement.querySelector('.toast-header');
    const body = document.getElementById('toast-body-content');
    
    header.className = `toast-header ${isError ? 'bg-danger' : 'bg-primary'} text-white`;
    body.textContent = message;
    
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
};

const showAdminToast = (message) => {
    const toastElement = document.getElementById('adminToast');
    if (!toastElement) return; // Only run on admin.html

    const body = document.getElementById('admin-toast-body-content');
    body.innerHTML = message;
    
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
};


const showSection = (sectionId) => {
    document.querySelectorAll('.page-section').forEach(section => {
        section.classList.add('d-none');
    });
    document.getElementById(sectionId).classList.remove('d-none');
    
    // Logic for Nav Links
    if (loggedInUser && (sectionId === 'booking' || sectionId === 'user-dashboard')) {
        document.getElementById('nav-login').classList.add('d-none');
        document.getElementById('nav-dashboard').classList.remove('d-none');
        document.getElementById('nav-logout').classList.remove('d-none');
    } else if (!loggedInUser) {
        document.getElementById('nav-login').classList.remove('d-none');
        document.getElementById('nav-dashboard').classList.add('d-none');
        document.getElementById('nav-logout').classList.add('d-none');
    }
    
    if (sectionId === 'booking') {
        populateCategorySelect();
        populateAddons();
        // Initial rendering of slots if date is pre-filled and category is selected
        const dateInput = document.getElementById('bookingDate');
        const categoryInput = document.getElementById('serviceCategory');
        if (dateInput.value && categoryInput.value) {
            renderAvailableTimeSlots(dateInput.value);
        }
        updateBookingSummary();
    }
};

const showAdminSection = (sectionId) => {
    document.querySelectorAll('.admin-section').forEach(section => {
        section.classList.add('d-none');
    });
    const sectionElement = document.getElementById(sectionId);
    if (sectionElement) {
        sectionElement.classList.remove('d-none');
    }
    
    document.querySelectorAll('#sidebar-wrapper a').forEach(link => link.classList.remove('active'));
    document.querySelector(`#sidebar-wrapper a[onclick*="${sectionId}"]`).classList.add('active');
};


// --- 3. CUSTOMER (USER) LOGIC ---

// 3.1 Authentication
const loginUser = (email, password) => {
    const user = users.find(u => u.email === email && u.password === password);
    if (user) {
        loggedInUser = user;
        saveData();
        showToast(`Welcome back, ${user.name.split(' ')[0]}!`);
        showSection('user-dashboard'); 
        
        // This relies on user_dashboard.js being loaded and defining renderSummary
        if (typeof renderSummary === 'function') {
            setTimeout(renderSummary, 50); 
        }
        
        return true;
    }
    return false;
};

const registerUser = (name, email, password) => {
    if (users.find(u => u.email === email)) {
        return false; // User already exists
    }
    const newUser = { id: `U${nextUserId++}`, name, email, password, phone: '' };
    users.push(newUser);
    saveData();
    return true;
};

const logoutUser = () => {
    loggedInUser = null;
    localStorage.removeItem('loggedInUser');
    showToast('You have been logged out.');
    showSection('home');
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('login-form')) {
        document.getElementById('login-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value;
            const password = document.getElementById('loginPassword').value;
            const message = document.getElementById('login-message');
            if (loginUser(email, password)) {
                message.textContent = '';
                this.reset();
            } else {
                message.textContent = 'Invalid email or password.';
            }
        });
        document.getElementById('register-form').addEventListener('submit', function(e) {
            e.preventDefault();
            const name = document.getElementById('regName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            const message = document.getElementById('register-message');
            if (registerUser(name, email, password)) {
                message.textContent = 'Registration successful! You can now log in.';
                this.reset();
            } else {
                message.textContent = 'Error: A user with this email already exists.';
            }
        });
    }
    
    // Listen for category change to trigger slot rendering
    if (document.getElementById('serviceCategory')) {
        document.getElementById('serviceCategory').addEventListener('change', function() {
            const dateInput = document.getElementById('bookingDate');
            if (dateInput.value) {
                renderAvailableTimeSlots(dateInput.value);
            }
        });
    }

    if (loggedInUser) {
        showSection('home'); 
    } else {
        showSection('home');
    }
});


// 3.2 Service List Rendering
const renderServices = () => {
    const container = document.getElementById('service-list-container');
    if (!container) return;
    container.innerHTML = '';

    categories.forEach(category => {
        const categoryServices = services.filter(s => s.categoryId === category.id);
        if (categoryServices.length === 0) return;

        let capacityInfo = '';
        if (category.id === 'C4') {
             capacityInfo = '<p class="text-info"><i class="bi bi-info-circle-fill"></i> **Capacity:** Up to 4 cars can be booked per hour in our dedicated wash bays.</p>';
        }

        let categoryHtml = `
            <div class="mb-5">
                <h3 class="text-primary"><i class="bi ${category.icon} me-2"></i> ${category.name}</h3>
                <p class="text-muted">${category.description}</p>
                ${capacityInfo}
                <div class="row g-4">
        `;

        categoryServices.forEach(service => {
            categoryHtml += `
                <div class="col-lg-4 col-md-6">
                    <div class="card h-100 shadow-sm border-0">
                        <div class="card-body">
                            <h5 class="card-title text-success"><i class="bi ${service.icon || 'bi-gear'} me-2"></i> ${service.name}</h5>
                            <p class="card-text text-muted">${service.description}</p>
                            <ul class="list-unstyled">
                                <li>**Price:** <span class="fw-bold text-dark">$${service.price.toFixed(2)}</span></li>
                                <li>**Est. Time:** ${service.duration} min</li>
                            </ul>
                            <button class="btn btn-sm btn-success w-100 mt-2" onclick="startBooking('${service.id}', '${category.id}')">Book Now <i class="bi bi-arrow-right-circle"></i></button>
                        </div>
                    </div>
                </div>
            `;
        });

        categoryHtml += `</div></div>`;
        container.innerHTML += categoryHtml;
    });
};

const startBooking = (serviceId, categoryId) => {
    if (!loggedInUser) {
        showToast('Please log in to make a booking.', true);
        showSection('login');
        return;
    }
    
    // Pre-select service in the form
    document.getElementById('serviceCategory').value = categoryId;
    populateServices(categoryId);

    // Wait for services to populate, then set the specific service
    setTimeout(() => {
        document.getElementById('serviceId').value = serviceId;
        updateBookingSummary();
        showSection('booking');
    }, 50);
};


// 3.3 Booking Form Logic
const populateCategorySelect = () => {
    const select = document.getElementById('serviceCategory');
    select.innerHTML = '<option value="">Select Category</option>';
    categories.forEach(cat => {
        select.innerHTML += `<option value="${cat.id}">${cat.name}</option>`;
    });
};

const populateServices = (categoryId) => {
    const select = document.getElementById('serviceId');
    select.innerHTML = '<option value="">Select Service</option>';
    
    if (categoryId) {
        const filteredServices = services.filter(s => s.categoryId === categoryId);
        filteredServices.forEach(s => {
            select.innerHTML += `<option value="${s.id}" data-duration="${s.duration}" data-price="${s.price.toFixed(2)}">${s.name} ($${s.price.toFixed(2)})</option>`;
        });
    }
    updateBookingSummary();
};

const populateAddons = () => {
    const container = document.getElementById('add-ons-container');
    container.innerHTML = '';
    
    addons.forEach(addon => {
        container.innerHTML += `
            <div class="form-check">
                <input class="form-check-input addon-checkbox" type="checkbox" value="${addon.id}" id="addon-${addon.id}"
                        data-price="${addon.extraPrice.toFixed(2)}" data-time="${addon.extraTime}" onchange="updateBookingSummary()">
                <label class="form-check-label" for="addon-${addon.id}">
                    **${addon.name}** (+ $${addon.extraPrice.toFixed(2)} / ${addon.extraTime} min) - <span class="text-muted">${addon.description}</span>
                </label>
            </div>
        `;
    });
};

/**
 * MODIFIED FUNCTION: Renders available time slots based on existing capacity (Bays).
 * Capacity is managed dynamically based on the service category selected.
 * @param {string} selectedDate - The date in YYYY-MM-DD format.
 */
const renderAvailableTimeSlots = (selectedDate) => {
    const timeSelect = document.getElementById('bookingTime');
    const categoryId = document.getElementById('serviceCategory').value;
    timeSelect.innerHTML = '';
    
    if (!selectedDate || !categoryId) {
        timeSelect.innerHTML = '<option value="">Select Category and Date</option>';
        return;
    }

    const maxCapacity = BAY_CAPACITY_CONFIG[categoryId] || BAY_CAPACITY_CONFIG['default'];
    
    const today = new Date().toISOString().split('T')[0];
    const currentTime = new Date().getHours() * 60 + new Date().getMinutes(); 

    // 1. Get COUNT of booked slots for the selected day/category
    const bookedCounts = bookings
        .filter(b => b.bookingDate === selectedDate)
        .filter(b => {
            // Find the category of the currently booked service
            const service = services.find(s => s.id === b.serviceId);
            return service && service.categoryId === categoryId;
        })
        .reduce((counts, b) => {
            // Count how many times each slot is booked
            counts[b.bookingTime] = (counts[b.bookingTime] || 0) + 1;
            return counts;
        }, {});

    // 2. Filter slots based on capacity and time
    const available = availableSlots.filter(slot => {
        const slotsBooked = bookedCounts[slot] || 0;
        
        // Exclude slots where capacity is reached
        if (slotsBooked >= maxCapacity) {
            return false;
        }

        // Exclude slots in the past if the date is today (with 30 min buffer)
        if (selectedDate === today) {
            const slotHour = parseInt(slot.split(':')[0]);
            const slotMinute = parseInt(slot.split(':')[1]);
            const slotTimeInMinutes = slotHour * 60 + slotMinute;
            
            if (slotTimeInMinutes <= currentTime + 30) { 
                return false;
            }
        }
        
        return true;
    });

    // 3. Render available slots
    if (available.length > 0) {
        timeSelect.innerHTML = '<option value="">Select Time Slot</option>';
        available.forEach(slot => {
            const remaining = maxCapacity - (bookedCounts[slot] || 0);
            timeSelect.innerHTML += `<option value="${slot}">${slot} (${remaining} slot${remaining !== 1 ? 's' : ''} left)</option>`;
        });
    } else {
        timeSelect.innerHTML = '<option value="">No Slots Available</option>';
        showToast(`All ${maxCapacity} slots are booked for this service/date or are in the past. Please try another day.`, true);
    }
};


const updateBookingSummary = () => {
    const serviceSelect = document.getElementById('serviceId');
    const addonCheckboxes = document.querySelectorAll('.addon-checkbox:checked');
    const timeSelect = document.getElementById('bookingTime');
    
    let basePrice = 0;
    let baseTime = 0;
    let addonsPrice = 0;
    let addonsTime = 0;
    let serviceName = 'No Service Selected';
    
    if (serviceSelect.value) {
        const selectedOption = serviceSelect.options[serviceSelect.selectedIndex];
        basePrice = parseFloat(selectedOption.dataset.price) || 0;
        baseTime = parseInt(selectedOption.dataset.duration) || 0;
        serviceName = selectedOption.textContent.replace(/\s\(\$.*\)/, ''); // Remove price from name
    }
    
    addonCheckboxes.forEach(checkbox => {
        addonsPrice += parseFloat(checkbox.dataset.price) || 0;
        addonsTime += parseInt(checkbox.dataset.time) || 0;
    });
    
    const totalPrice = basePrice + addonsPrice;
    const totalTime = baseTime + addonsTime;
    
    // Check if a time slot is selected and valid
    if (!timeSelect.value && timeSelect.options.length > 1) {
          document.getElementById('summary-service-name').textContent = '⚠️ Select Time & Service';
          document.getElementById('summary-total-price').textContent = `$0.00`;
          document.getElementById('summary-total-time').textContent = `N/A`;
          return; // Prevent form submission and display zero if required fields are missing
    }


    document.getElementById('summary-service-name').textContent = serviceName;
    document.getElementById('summary-base-price').textContent = `$${basePrice.toFixed(2)}`;
    document.getElementById('summary-addons-price').textContent = `$${addonsPrice.toFixed(2)}`;
    document.getElementById('summary-total-price').textContent = `$${totalPrice.toFixed(2)}`;
    document.getElementById('summary-total-time').textContent = `${totalTime} min`;
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('booking-form')) {
        document.getElementById('booking-form').addEventListener('submit', function(e) {
            e.preventDefault();
            if (!loggedInUser) {
                showToast('You must be logged in to book a service.', true);
                showSection('login');
                return;
            }
            
            const serviceId = document.getElementById('serviceId').value;
            const categoryId = document.getElementById('serviceCategory').value;
            const bookingTime = document.getElementById('bookingTime').value; // Get selected time slot
            
            if (!bookingTime) {
                showToast('Please select an available time slot.', true);
                return;
            }
            
            const service = services.find(s => s.id === serviceId);
            const category = categories.find(c => c.id === categoryId);
            
            if (!service) {
                showToast('Please select a valid service.', true);
                return;
            }

            const addonCheckboxes = document.querySelectorAll('.addon-checkbox:checked');
            const selectedAddons = Array.from(addonCheckboxes).map(cb => {
                const addonData = addons.find(a => a.id === cb.value);
                return { 
                    id: cb.value, 
                    name: addonData.name, 
                    price: parseFloat(cb.dataset.price), 
                    time: parseInt(cb.dataset.time) 
                };
            });
            
            const basePrice = service.price;
            const baseTime = service.duration;
            const addonsPrice = selectedAddons.reduce((sum, a) => sum + a.price, 0);
            const addonsTime = selectedAddons.reduce((sum, a) => sum + a.time, 0);
            const totalPrice = basePrice + addonsPrice;
            const totalTime = baseTime + addonsTime;
            
            const newBooking = {
                id: `B${nextBookingId++}`,
                userId: loggedInUser.id,
                userName: loggedInUser.name,
                userEmail: loggedInUser.email,
                carMake: document.getElementById('carMake').value,
                carModel: document.getElementById('carModel').value,
                carReg: document.getElementById('carReg').value,
                carColor: document.getElementById('carColor').value,
                carYear: document.getElementById('carYear').value,
                serviceId: serviceId,
                serviceName: service.name,
                categoryName: category.name,
                addons: selectedAddons,
                basePrice: basePrice,
                addonsPrice: addonsPrice,
                totalPrice: totalPrice,
                totalTime: totalTime,
                bookingDate: document.getElementById('bookingDate').value,
                bookingTime: bookingTime.split(' ')[0], // Only save time (HH:MM)
                submissionDate: new Date().toISOString(),
                status: 'Pending',
                staffId: null,
                paymentMethod: null
            };
            
            bookings.unshift(newBooking); // Add to the front
            saveData();
            
            // Show confirmation and reset form
            document.getElementById('booking-message').innerHTML = `<i class="bi bi-check-circle-fill"></i> Booking #${newBooking.id} submitted! You will receive a confirmation shortly.`;
            this.reset();
            updateBookingSummary();
            showToast(`Booking #${newBooking.id} submitted for ${service.name}. Status: Pending.`);
            
            // Re-render slots after booking to show it's taken
            renderAvailableTimeSlots(newBooking.bookingDate);
            
            // Simulate Admin Notification
            if (document.getElementById('adminToast')) {
                showAdminToast(`New booking **#${newBooking.id}** received for ${newBooking.userName} (${newBooking.serviceName}).`);
            }
        });
    }
});


// 3.4 User Dashboard (Simplified entry point - content rendering is in user_dashboard.js)
const renderUserDashboard = () => {
    if (!loggedInUser) return;
    if (typeof renderSummary === 'function') {
        renderSummary(); // Calls the default view in the user_dashboard tabs
    }
};


const viewBookingDetails = (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    const modalBody = document.getElementById('modal-booking-details');
    const progressBody = document.getElementById('modal-booking-progress');
    const downloadBtn = document.getElementById('modal-download-invoice');
    
    // Details HTML
    modalBody.innerHTML = `
        <h5 class="text-success">${booking.serviceName} (${booking.categoryName})</h5>
        <p>Booking ID: **${booking.id}** | Date: **${new Date(booking.bookingDate).toLocaleDateString()}** at **${booking.bookingTime}**</p>
        <h6>Car Details:</h6>
        <p>${booking.carMake} ${booking.carModel} (${booking.carYear}) - Reg: ${booking.carReg}</p>
        <h6>Pricing:</h6>
        <ul class="list-unstyled">
            <li>Base Price: $${booking.basePrice.toFixed(2)}</li>
            <li>Add-ons Total: $${booking.addonsPrice.toFixed(2)}</li>
            <li class="fw-bold fs-5 text-success">Total Price: $${booking.totalPrice.toFixed(2)}</li>
        </ul>
        ${booking.staffId ? `<p>Assigned Staff: **${staff.find(s => s.id === booking.staffId)?.name || 'N/A'}**</p>` : ''}
        ${booking.paymentMethod ? `<p>Payment Method: **${booking.paymentMethod}**</p>` : ''}
    `;

    // Progress Steps HTML
    const steps = ['Pending', 'Accepted', 'Car Received', 'Detailing in Process', 'Completed', 'Ready for Pickup'];
    const currentStepIndex = steps.indexOf(booking.status);
    
    progressBody.innerHTML = `
        <div class="progress mb-3" style="height: 20px;">
            <div class="progress-bar progress-bar-striped progress-bar-animated bg-info" role="progressbar" 
                 style="width: ${((currentStepIndex + 1) / steps.length) * 100}%" 
                 aria-valuenow="${currentStepIndex + 1}" aria-valuemin="0" aria-valuemax="${steps.length}">
                ${booking.status}
            </div>
        </div>
        <div class="d-flex justify-content-between text-center">
            ${steps.map((step, index) => `
                <div class="step ${index <= currentStepIndex ? 'text-success fw-bold' : 'text-muted'}">
                    ${index <= currentStepIndex ? '<i class="bi bi-check-circle-fill"></i>' : '<i class="bi bi-circle"></i>'}<br>
                    <small>${step}</small>
                </div>
            `).join('')}
        </div>
    `;
    
    // Invoice Button
    if (booking.status === 'Completed' || booking.status === 'Ready for Pickup') {
        downloadBtn.classList.remove('d-none');
        downloadBtn.dataset.bookingId = bookingId;
    } else {
        downloadBtn.classList.add('d-none');
        downloadBtn.dataset.bookingId = '';
    }

    const modal = new bootstrap.Modal(document.getElementById('bookingDetailModal'));
    modal.show();
};

const rebookService = (serviceId, categoryId, carMake, carModel, carReg, carColor, carYear) => {
    if (!loggedInUser) {
        showToast('Please log in to re-book.', true);
        showSection('login');
        return;
    }
    
    // Fill Car Details
    document.getElementById('carMake').value = carMake;
    document.getElementById('carModel').value = carModel;
    document.getElementById('carReg').value = carReg;
    document.getElementById('carColor').value = carColor;
    document.getElementById('carYear').value = carYear;
    
    // Fill Service Details and navigate
    if (categoryId) document.getElementById('serviceCategory').value = categoryId;
    populateServices(categoryId);

    setTimeout(() => {
        if (serviceId) document.getElementById('serviceId').value = serviceId;
        updateBookingSummary();
        // Trigger slot rendering for today's date
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('bookingDate').value = today;
        renderAvailableTimeSlots(today);
        
        showSection('booking');
        showToast('Booking form pre-filled. Select date/time and add-ons to confirm.', false);
    }, 100);
};

// --- 4. ADMIN LOGIC (Unchanged, relies on updated utility functions) ---

const renderAdminDashboard = () => {
    if (typeof window === 'undefined' || !document.getElementById('admin-dashboard')) return; // Check if on admin page

    const today = new Date().toISOString().split('T')[0];
    const firstOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];

    const todayBookings = bookings.filter(b => b.bookingDate === today);
    const pendingBookings = bookings.filter(b => b.status === 'Pending');
    const completedBookings = bookings.filter(b => b.status === 'Completed' || b.status === 'Ready for Pickup');
    
    const monthlyRevenue = completedBookings
        .filter(b => b.bookingDate >= firstOfMonth)
        .reduce((sum, b) => sum + b.totalPrice, 0);

    const serviceCounts = bookings.reduce((counts, b) => {
        counts[b.serviceName] = (counts[b.serviceName] || 0) + 1;
        return counts;
    }, {});
    
    const mostBooked = Object.keys(serviceCounts).sort((a, b) => serviceCounts[b] - serviceCounts[a])[0] || 'N/A';

    document.getElementById('dash-today-bookings').textContent = todayBookings.length;
    document.getElementById('dash-pending-bookings').textContent = pendingBookings.length;
    document.getElementById('dash-monthly-revenue').textContent = `$${monthlyRevenue.toFixed(2)}`;
    document.getElementById('dash-most-booked').textContent = mostBooked;

    // --- Chart.js Simulation ---
    // Daily Bookings Chart Data (Last 7 days)
    const dates = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
    }
    
    const dailyBookingsData = dates.map(date => bookings.filter(b => b.bookingDate === date).length);
    
    const dailyBookingsCtx = document.getElementById('dailyBookingsChart');
    if (window.dailyBookingsChart) window.dailyBookingsChart.destroy();
    window.dailyBookingsChart = new Chart(dailyBookingsCtx, {
        type: 'bar',
        data: {
            labels: dates.map(d => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
            datasets: [{
                label: 'Bookings',
                data: dailyBookingsData,
                backgroundColor: 'rgba(54, 162, 235, 0.5)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
    });
    
    // Top Services Chart Data (Pie)
    const topServices = Object.entries(serviceCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5);
        
    const topServicesCtx = document.getElementById('topServicesChart');
    if (window.topServicesChart) window.topServicesChart.destroy();
    window.topServicesChart = new Chart(topServicesCtx, {
        type: 'pie',
        data: {
            labels: topServices.map(([name]) => name),
            datasets: [{
                label: 'Total Bookings',
                data: topServices.map(([, count]) => count),
                backgroundColor: ['#0d6efd', '#198754', '#ffc107', '#dc3545', '#6c757d'],
            }]
        },
        options: { responsive: true, plugins: { legend: { position: 'right' } } }
    });
};


// 4.2 Booking Management
const renderAdminBookings = () => {
    const tableBody = document.getElementById('bookings-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = '';
    
    const filterDate = document.getElementById('booking-filter-date').value;
    const filterStatus = document.getElementById('booking-filter-status').value;
    
    let filteredBookings = bookings;

    if (filterDate) {
        filteredBookings = filteredBookings.filter(b => b.bookingDate === filterDate);
    }
    if (filterStatus) {
        filteredBookings = filteredBookings.filter(b => b.status === filterStatus);
    }
    
    filteredBookings.forEach(booking => {
        const assignedStaff = staff.find(s => s.id === booking.staffId);
        
        tableBody.innerHTML += `
            <tr>
                <td>${booking.id}</td>
                <td>${booking.userName} <br><small class="text-muted">${booking.userEmail}</small></td>
                <td>${booking.carMake} ${booking.carModel} <br><small class="text-muted">${booking.carReg}</small></td>
                <td>${booking.serviceName}</td>
                <td>${new Date(booking.bookingDate).toLocaleDateString()} @ ${booking.bookingTime}</td>
                <td class="fw-bold text-success">$${booking.totalPrice.toFixed(2)}</td>
                <td>${getBookingStatusBadge(booking.status)}</td>
                <td>${assignedStaff ? assignedStaff.name : 'Unassigned'}</td>
                <td>
                    <div class="btn-group" role="group">
                        <button class="btn btn-sm btn-warning" onclick="openStatusModal('${booking.id}')"><i class="bi bi-pencil-square"></i> Status</button>
                        <button class="btn btn-sm btn-info text-white" onclick="openStaffModal('${booking.id}')"><i class="bi bi-person-add"></i> Assign</button>
                        ${(booking.status === 'Completed' || booking.status === 'Ready for Pickup') ? 
                            `<button class="btn btn-sm btn-danger" onclick="generateInvoicePdf('${booking.id}', true)"><i class="bi bi-file-pdf"></i> Invoice</button>` : ''}
                    </div>
                </td>
            </tr>
        `;
    });
    
    if (filteredBookings.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9" class="text-center">No bookings found for the selected filters.</td></tr>';
    }
};

const openStatusModal = (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;

    document.getElementById('modal-status-booking-id').textContent = bookingId;
    document.getElementById('newStatus').value = booking.status;
    document.getElementById('paymentMethod').value = booking.paymentMethod || 'Cash';

    const modal = new bootstrap.Modal(document.getElementById('statusModal'));
    modal.show();
};

const updateBookingStatus = () => {
    const bookingId = document.getElementById('modal-status-booking-id').textContent;
    const newStatus = document.getElementById('newStatus').value;
    const paymentMethod = document.getElementById('paymentMethod').value;
    
    const bookingIndex = bookings.findIndex(b => b.id === bookingId);
    if (bookingIndex === -1) return;
    
    const oldStatus = bookings[bookingIndex].status;
    bookings[bookingIndex].status = newStatus;
    bookings[bookingIndex].paymentMethod = newStatus === 'Completed' || newStatus === 'Ready for Pickup' ? paymentMethod : null;
    
    saveData();
    renderAdminBookings();
    
    const statusModal = bootstrap.Modal.getInstance(document.getElementById('statusModal'));
    statusModal.hide();
    
    // Simulate User Notification
    if (newStatus === 'Accepted') {
        showToast(`Your booking #${bookingId} for ${bookings[bookingIndex].serviceName} has been **CONFIRMED**!`, false);
    } else if (newStatus === 'Ready for Pickup') {
        showToast(`Your car is ready! Booking #${bookingId} is **Ready for Pickup**.`, false);
    }
    
    // If the user dashboard is active, refresh the bookings list
    if (document.getElementById('user-dashboard') && document.getElementById('user-dashboard').classList.contains('d-none') === false) {
         if (typeof renderBookingsContent === 'function') renderBookingsContent();
    }
};

const renderStaffOptions = () => {
    const select = document.getElementById('assignedStaffId');
    if (!select) return;
    select.innerHTML = '<option value="">Select Staff</option>';
    staff.forEach(s => {
        select.innerHTML += `<option value="${s.id}">${s.name} (${s.role})</option>`;
    });
};

const openStaffModal = (bookingId) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) return;
    
    document.getElementById('modal-staff-booking-id').textContent = bookingId;
    document.getElementById('assignedStaffId').value = booking.staffId || '';

    const modal = new bootstrap.Modal(document.getElementById('staffModal'));
    modal.show();
};

const assignStaffToBooking = () => {
    const bookingId = document.getElementById('modal-staff-booking-id').textContent;
    const staffId = document.getElementById('assignedStaffId').value;
    
    const bookingIndex = bookings.findIndex(b => b.id === bookingId);
    if (bookingIndex === -1) return;
    
    bookings[bookingIndex].staffId = staffId || null;
    saveData();
    renderAdminBookings();
    
    const staffModal = bootstrap.Modal.getInstance(document.getElementById('staffModal'));
    staffModal.hide();
    
    const staffName = staff.find(s => s.id === staffId)?.name || 'Unassigned';
    showAdminToast(`Booking **#${bookingId}** assigned to **${staffName}**.`);
};

// 4.3 Management of Services, Categories, Addons, Staff (Unchanged)

const renderServicesManagement = () => {
    if (!document.getElementById('admin-services')) return;
    
    // Categories Management (Unchanged)
    const catBody = document.getElementById('categories-management-body');
    catBody.innerHTML = `
        <h5 class="mt-2">Existing Categories:</h5>
        <ul class="list-group mb-3">
            ${categories.map(c => `<li class="list-group-item d-flex justify-content-between align-items-center">${c.name} <i class="bi ${c.icon}"></i></li>`).join('')}
        </ul>
        <form onsubmit="event.preventDefault(); addCategory(this);">
            <div class="row g-3">
                <div class="col-md-4"><input type="text" class="form-control" id="newCatName" placeholder="Name" required></div>
                <div class="col-md-6"><input type="text" class="form-control" id="newCatDesc" placeholder="Description" required></div>
                <div class="col-md-2"><button type="submit" class="btn btn-primary w-100">Add Category</button></div>
            </div>
        </form>
    `;

    // Services Management (Unchanged)
    const svcBody = document.getElementById('services-management-body');
    svcBody.innerHTML = `
        <h5 class="mt-2">Existing Services:</h5>
        <div class="table-responsive mb-3">
            <table class="table table-sm">
                <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Time (min)</th></tr></thead>
                <tbody>
                    ${services.map(s => `
                        <tr>
                            <td>${s.name}</td>
                            <td>${categories.find(c => c.id === s.categoryId)?.name || 'N/A'}</td>
                            <td>$${s.price.toFixed(2)}</td>
                            <td>${s.duration}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <form onsubmit="event.preventDefault(); addService(this);">
            <div class="row g-3">
                <div class="col-md-3">
                    <select class="form-select" id="newSvcCatId" required>
                        <option value="">Select Category</option>
                        ${categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}
                    </select>
                </div>
                <div class="col-md-3"><input type="text" class="form-control" id="newSvcName" placeholder="Service Name" required></div>
                <div class="col-md-3"><input type="number" class="form-control" id="newSvcPrice" placeholder="Price ($)" step="0.01" required></div>
                <div class="col-md-1"><input type="number" class="form-control" id="newSvcDuration" placeholder="Time (min)" required></div>
                <div class="col-md-2"><button type="submit" class="btn btn-primary w-100">Add Service</button></div>
            </div>
        </form>
    `;

    // Add-ons Management (Unchanged)
    const addonBody = document.getElementById('addons-management-body');
    addonBody.innerHTML = `
        <h5 class="mt-2">Existing Add-ons:</h5>
        <ul class="list-group mb-3">
            ${addons.map(a => `<li class="list-group-item d-flex justify-content-between align-items-center">${a.name} (+$${a.extraPrice.toFixed(2)} / ${a.extraTime} min)</li>`).join('')}
        </ul>
        <form onsubmit="event.preventDefault(); addAddon(this);">
            <div class="row g-3">
                <div class="col-md-3"><input type="text" class="form-control" id="newAddonName" placeholder="Name" required></div>
                <div class="col-md-3"><input type="number" class="form-control" id="newAddonPrice" placeholder="Extra Price ($)" step="0.01" required></div>
                <div class="col-md-3"><input type="number" class="form-control" id="newAddonTime" placeholder="Extra Time (min)" required></div>
                <div class="col-md-3"><button type="submit" class="btn btn-primary w-100">Add Add-on</button></div>
            </div>
        </form>
    `;
    
    // Time Slot Management
    renderSlotManagement();
};

const renderSlotManagement = () => {
    const adminServicesSection = document.getElementById('admin-services');
    if (!adminServicesSection) return;

    let slotsHtml = `
        <div class="card shadow mt-4">
            <div class="card-header bg-info text-white"><i class="bi bi-calendar-range"></i> Workshop Time Slots Management (Daily)</div>
            <div class="card-body">
                <h5 class="mt-2">Current Daily Slots:</h5>
                <div class="d-flex flex-wrap mb-3" id="current-slots-list">
                    ${availableSlots.map(slot => `<span class="badge bg-secondary m-1">${slot} <button class="btn-close btn-close-white ms-1" onclick="deleteSlot('${slot}')"></button></span>`).join('')}
                </div>
                <form onsubmit="event.preventDefault(); addSlot(this);">
                    <h5 class="mt-4">Add New Slot (HH:MM 24hr format):</h5>
                    <div class="row g-3">
                        <div class="col-md-4"><input type="time" class="form-control" id="newSlotTime" placeholder="HH:MM" required></div>
                        <div class="col-md-4"><button type="submit" class="btn btn-info w-100">Add Slot</button></div>
                    </div>
                </form>
                <div class="alert alert-warning mt-3">
                    **Bay Capacity:** Car Wash Packages (C4) have a capacity of **4 slots** per time slot. Other services have a capacity of **1 slot**. This is hardcoded in **BAY_CAPACITY_CONFIG** in this script.
                </div>
            </div>
        </div>
    `;
    
    const slotsTabBody = document.getElementById('tab-slots') || document.getElementById('admin-services');
    if (slotsTabBody) {
        if (!document.getElementById('slots-management-container')) {
              const container = document.createElement('div');
              container.id = 'slots-management-container';
              slotsTabBody.appendChild(container);
        }
        document.getElementById('slots-management-container').innerHTML = slotsHtml;
    }
    
    
};

const addSlot = (form) => {
    const time = form.newSlotTime.value;
    if (time && !availableSlots.includes(time)) {
        availableSlots.push(time);
        availableSlots.sort(); // Keep them sorted
        saveData();
        renderSlotManagement();
        showAdminToast(`Slot **${time}** added successfully.`);
    } else {
        showAdminToast('Invalid time or slot already exists.', true);
    }
};

const deleteSlot = (time) => {
    availableSlots = availableSlots.filter(slot => slot !== time);
    saveData();
    renderSlotManagement();
    showAdminToast(`Slot **${time}** deleted.`);
};


const addCategory = (form) => {
    const name = form.newCatName.value;
    const desc = form.newCatDesc.value;
    const newCat = { id: `C${categories.length + 1}`, name, icon: 'bi-box', description: desc };
    categories.push(newCat);
    saveData();
    renderServicesManagement();
};

const addService = (form) => {
    const newSvc = {
        id: `S${services.length + 1}`,
        categoryId: form.newSvcCatId.value,
        name: form.newSvcName.value,
        description: 'No description provided.',
        price: parseFloat(form.newSvcPrice.value),
        duration: parseInt(form.newSvcDuration.value),
        icon: 'bi-wrench'
    };
    services.push(newSvc);
    saveData();
    renderServicesManagement();
};

const addAddon = (form) => {
    const newAddon = {
        id: `A${addons.length + 1}`,
        name: form.newAddonName.value,
        description: 'No description provided.',
        extraPrice: parseFloat(form.newAddonPrice.value),
        extraTime: parseInt(form.newAddonTime.value)
    };
    addons.push(newAddon);
    saveData();
    renderServicesManagement();
};

const renderStaffManagement = () => {
    if (!document.getElementById('staff-management-body')) return;
    const staffBody = document.getElementById('staff-management-body');
    staffBody.innerHTML = `
        <h5 class="mt-2">Current Staff:</h5>
        <div class="table-responsive mb-3">
            <table class="table table-sm">
                <thead><tr><th>Name</th><th>Role</th><th>Phone</th><th>Actions</th></tr></thead>
                <tbody>
                    ${staff.map(s => `
                        <tr>
                            <td>${s.name}</td>
                            <td>${s.role}</td>
                            <td>${s.phone}</td>
                            <td><button class="btn btn-sm btn-danger" onclick="deleteStaff('${s.id}')">Delete</button></td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        <h5 class="mt-4">Add New Staff:</h5>
        <form onsubmit="event.preventDefault(); addStaff(this);">
            <div class="row g-3">
                <div class="col-md-3"><input type="text" class="form-control" id="newStaffName" placeholder="Name" required></div>
                <div class="col-md-3">
                    <select class="form-select" id="newStaffRole" required>
                        <option value="Detailer">Detailer</option>
                        <option value="Washer">Washer</option>
                        <option value="Mechanic">Mechanic</option>
                    </select>
                </div>
                <div class="col-md-3"><input type="tel" class="form-control" id="newStaffPhone" placeholder="Phone" required></div>
                <div class="col-md-3"><button type="submit" class="btn btn-primary w-100">Add Staff</button></div>
            </div>
        </form>
    `;
};

const addStaff = (form) => {
    const newStaff = {
        id: `ST${staff.length + 1}`,
        name: form.newStaffName.value,
        role: form.newStaffRole.value,
        phone: form.newStaffPhone.value
    };
    staff.push(newStaff);
    saveData();
    renderStaffManagement();
    renderStaffOptions(); // Update staff list in modal
};

const deleteStaff = (staffId) => {
    staff = staff.filter(s => s.id !== staffId);
    saveData();
    renderStaffManagement();
    renderStaffOptions();
};

// 4.4 Reports & Export (Unchanged)

const renderReports = () => {
    const reportsBody = document.getElementById('reports-table-body');
    if (!reportsBody) return;
    reportsBody.innerHTML = '';

    const startDate = document.getElementById('report-start-date').value;
    const endDate = document.getElementById('report-end-date').value;

    let filteredBookings = bookings;
    if (startDate) {
        filteredBookings = filteredBookings.filter(b => b.bookingDate >= startDate);
    }
    if (endDate) {
        filteredBookings = filteredBookings.filter(b => b.bookingDate <= endDate);
    }

    // Group by Date for simplicity
    const dailyData = filteredBookings.reduce((acc, booking) => {
        const date = booking.bookingDate;
        acc[date] = acc[date] || { count: 0, revenue: 0 };
        acc[date].count += 1;
        if (booking.status === 'Completed' || booking.status === 'Ready for Pickup') {
            acc[date].revenue += booking.totalPrice;
        }
        return acc;
    }, {});
    
    // Sort dates
    const sortedDates = Object.keys(dailyData).sort();

    sortedDates.forEach(date => {
        const data = dailyData[date];
        reportsBody.innerHTML += `
            <tr>
                <td>${new Date(date).toLocaleDateString()}</td>
                <td>${data.count}</td>
                <td>$${data.revenue.toFixed(2)}</td>
            </tr>
        `;
    });

    if (sortedDates.length === 0) {
        reportsBody.innerHTML = '<tr><td colspan="3" class="text-center">No data for selected period.</td></tr>';
    }
};

const exportReport = (type) => {
    if (type === 'csv') {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Date,Bookings Count,Total Revenue\n";

        const table = document.getElementById('reports-table');
        table.querySelectorAll('tbody tr').forEach(row => {
            const rowData = Array.from(row.querySelectorAll('td')).map(td => td.textContent.replace('$', ''));
            if (rowData.length > 1) { // Skip "No data" row
                csvContent += rowData.join(',') + "\n";
            }
        });
        
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "driveclean_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showAdminToast('Report exported as CSV.');
    } else if (type === 'pdf') {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        
        doc.text("DriveClean Workshop - Booking Report", 14, 15);
        
        // AutoTable generation from the HTML table
        doc.autoTable({
            html: '#reports-table',
            startY: 25,
            headStyles: { fillColor: [33, 37, 41] }, // Dark background
            styles: { fontSize: 10 }
        });
        
        doc.save('driveclean_report.pdf');
        showAdminToast('Report exported as PDF.');
    }
};


// 4.5 Invoices & PDF Generation

const generateInvoicePdf = (bookingId, isAdmin = false) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (!booking) {
        if (!isAdmin) showToast('Invoice not found.', true);
        return;
    }
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const workshopName = "DriveClean Premium Detailing";
    const workshopAddress = "123 Workshop Lane, Detail City, 90210";
    const workshopPhone = "555-DETAILING";
    const workshopEmail = "info@driveclean.com";
    const taxRate = 0.05; // 5% GST/Tax

    // --- Calculate final pricing ---
    const subtotal = booking.totalPrice / (1 + taxRate);
    const taxAmount = booking.totalPrice - subtotal;
    const finalTotal = booking.totalPrice;

    let y = 15;
    
    // 1. Header (Workshop Info)
    doc.setFontSize(22);
    doc.setFont(undefined, 'bold');
    doc.text(workshopName, 105, y, null, null, "center");
    y += 7;
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(workshopAddress, 105, y, null, null, "center");
    y += 5;
    doc.text(`Phone: ${workshopPhone} | Email: ${workshopEmail}`, 105, y, null, null, "center");
    y += 10;
    doc.setDrawColor(0);
    doc.line(10, y, 200, y);
    y += 5;

    // 2. Invoice Details
    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.text("INVOICE", 10, y);
    y += 7;
    
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text(`Invoice Number: ${booking.id}`, 10, y);
    doc.text(`Completion Date: ${new Date(booking.submissionDate).toLocaleDateString()}`, 10, y + 5);
    doc.text(`Payment Method: ${booking.paymentMethod || 'N/A'}`, 10, y + 10);
    
    // Customer/Car Details
    doc.setFont(undefined, 'bold');
    doc.text("BILLED TO:", 110, y);
    doc.setFont(undefined, 'normal');
    doc.text(`Name: ${booking.userName}`, 110, y + 5);
    doc.text(`Email: ${booking.userEmail}`, 110, y + 10);
    y += 15;
    
    doc.setFont(undefined, 'bold');
    doc.text("VEHICLE:", 110, y);
    doc.setFont(undefined, 'normal');
    doc.text(`${booking.carMake} ${booking.carModel} (${booking.carYear})`, 110, y + 5);
    doc.text(`Registration: ${booking.carReg}`, 110, y + 10);
    y += 15;

    // 3. Service Items Table
    const tableData = [
        ['ITEM DESCRIPTION', 'DURATION (min)', 'UNIT PRICE', 'AMOUNT'],
        [`${booking.serviceName} (${booking.categoryName})`, booking.totalTime - booking.addons.reduce((sum, a) => sum + a.time, 0), `$${booking.basePrice.toFixed(2)}`, `$${booking.basePrice.toFixed(2)}`],
        ...booking.addons.map(a => [`Add-on: ${a.name}`, a.time, `$${a.price.toFixed(2)}`, `$${a.price.toFixed(2)}`])
    ];

    doc.autoTable({
        startY: y,
        head: [tableData[0]],
        body: tableData.slice(1),
        theme: 'striped',
        headStyles: { fillColor: [52, 58, 64], textColor: 255 },
        styles: { fontSize: 10 },
        margin: { top: 10, right: 10, bottom: 10, left: 10 },
        columnStyles: {
            0: { cellWidth: 80 },
            1: { cellWidth: 30, halign: 'center' },
            2: { cellWidth: 40, halign: 'right' },
            3: { cellWidth: 40, halign: 'right' },
        },
        didDrawPage: (data) => { y = data.cursor.y + 5; } // Update Y position after table
    });

    // 4. Summary & Pricing
    doc.setFont(undefined, 'normal');
    doc.text("Subtotal:", 150, y);
    doc.text(`$${subtotal.toFixed(2)}`, 190, y, null, null, "right");
    y += 5;
    doc.text(`Tax/GST (${(taxRate * 100).toFixed(0)}%):`, 150, y);
    doc.text(`$${taxAmount.toFixed(2)}`, 190, y, null, null, "right");
    y += 5;
    
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text("TOTAL AMOUNT:", 150, y + 2);
    doc.text(`$${finalTotal.toFixed(2)}`, 190, y + 2, null, null, "right");
    y += 10;
    
    // 5. QR Code 
    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.text("Scan for Booking Status:", 10, y);
    doc.rect(10, y + 2, 30, 30); 
    doc.text(`Booking ID: ${bookingId}`, 15, y + 37);
    y += 45;
    
    // Footer
    doc.setFontSize(10);
    doc.setFont(undefined, 'italic');
    doc.text("Thank you for choosing DriveClean! Please present this invoice upon pickup.", 105, 290, null, null, "center");

    doc.save(`invoice_${bookingId}.pdf`);
    if (isAdmin) showAdminToast(`Invoice ${bookingId} generated.`);
};

// --- 5. INITIAL LOAD ---
document.addEventListener('DOMContentLoaded', () => {
    saveData(); // Ensure initial data is stored
    if (document.getElementById('serviceCategory')) populateCategorySelect();
    if (document.getElementById('add-ons-container')) populateAddons();
    
    // Check if on Admin page and run appropriate initial rendering
    if (document.getElementById('admin-dashboard') && localStorage.getItem('isAdminLoggedIn') === 'true') {
        renderAdminDashboard();
        renderStaffOptions();
        renderSlotManagement(); // Initial render of slot management
    }
});