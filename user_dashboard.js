// user_dashboard.js
// Dedicated logic for the multi-tab user dashboard (replaces the simplified logic in app.js)

// ASSUMES app.js has loaded and exposed global data and functions:
// bookings, users, loggedInUser, saveData, getBookingStatusBadge, showToast, viewBookingDetails, rebookService

// --- VEHICLE LOGIC (My Vehicles Tab) ---

/**
 * Extracts and displays unique vehicle information from the user's past bookings.
 */
const renderVehicleContent = () => {
    const listContainer = document.getElementById('user-vehicles-list');
    if (!loggedInUser || !listContainer) return;
    listContainer.innerHTML = '';

    // Filter bookings for the current user
    const userBookings = bookings.filter(b => b.userId === loggedInUser.id);
    const uniqueVehicles = new Map();

    // Use car registration as a unique key to collect unique cars
    userBookings.forEach(b => {
        const key = b.carReg ? b.carReg.toUpperCase() : `${b.carMake}-${b.carModel}-${b.carColor}`;
        if (!uniqueVehicles.has(key)) {
            uniqueVehicles.set(key, {
                make: b.carMake,
                model: b.carModel,
                reg: b.carReg,
                color: b.carColor,
                year: b.carYear
            });
        }
    });

    if (uniqueVehicles.size === 0) {
        listContainer.innerHTML = `<div class="col-12"><div class="alert alert-info">You haven't registered any vehicles through a booking yet.</div></div>`;
        return;
    }

    uniqueVehicles.forEach(car => {
        listContainer.innerHTML += `
            <div class="col-lg-6">
                <div class="card shadow-sm border-secondary h-100">
                    <div class="card-body">
                        <h5 class="card-title text-success">${car.make} ${car.model} (${car.year})</h5>
                        <p class="card-text">
                            <i class="bi bi-tag"></i> **Registration:** ${car.reg || 'N/A'}<br>
                            <i class="bi bi-palette"></i> **Color:** ${car.color}
                        </p>
                        <button class="btn btn-sm btn-outline-primary" 
                                onclick="rebookService(null, null, '${car.make}', '${car.model}', '${car.reg}', '${car.color}', '${car.year}')">
                            <i class="bi bi-calendar-plus"></i> Re-book This Vehicle
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
};

// --- PROFILE LOGIC (Editable Profile Info Tab) ---

/**
 * Renders the user's profile information into the edit form fields.
 */
const renderProfileContent = () => {
    if (!loggedInUser) return;
    
    // Ensure the data in the form is synced with the latest loggedInUser object
    document.getElementById('profileName').value = loggedInUser.name;
    document.getElementById('profileEmail').value = loggedInUser.email;
    document.getElementById('profilePhone').value = loggedInUser.phone || '';
    document.getElementById('profilePassword').value = ''; // Always blank on load
    document.getElementById('profile-message').textContent = '';
    document.getElementById('profile-message').classList.remove('text-danger', 'text-success');
};

/**
 * Handles the submission of the profile edit form.
 */
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('profile-edit-form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const messageElement = document.getElementById('profile-message');
            messageElement.textContent = '';
            messageElement.className = 'mt-3 text-success';
            
            const newName = document.getElementById('profileName').value;
            const newPhone = document.getElementById('profilePhone').value;
            const newPassword = document.getElementById('profilePassword').value;

            // Find and update the user object in the main 'users' array
            const userIndex = users.findIndex(u => u.id === loggedInUser.id);
            if (userIndex !== -1) {
                users[userIndex].name = newName;
                users[userIndex].phone = newPhone;
                
                if (newPassword) {
                    users[userIndex].password = newPassword;
                }

                // Also update the currently loggedInUser object and persist to storage
                loggedInUser.name = newName;
                loggedInUser.phone = newPhone;
                if (newPassword) loggedInUser.password = newPassword; 
                
                saveData();
                showToast('Profile saved!', false);

                messageElement.textContent = newPassword ? 'Profile and password updated successfully!' : 'Profile information updated successfully!';
                renderProfileContent(); // Re-render to clear password field and reload data
            } else {
                messageElement.textContent = 'Error: User data not found.';
                messageElement.classList.remove('text-success');
                messageElement.classList.add('text-danger');
            }
        });
    }
});


// --- SUMMARY LOGIC (Summary Tab) ---

/**
 * Renders the overall summary cards and a list of last 3 bookings.
 */
const renderSummary = () => {
    if (!loggedInUser) return;

    // Filter and sort all user bookings by submission date (most recent first)
    const userBookings = bookings
        .filter(b => b.userId === loggedInUser.id)
        .sort((a, b) => new Date(b.submissionDate) - new Date(a.submissionDate));
    
    const now = new Date();
    
    // Determine upcoming (booking date/time is in the future and not completed)
    const upcomingBookings = userBookings.filter(b => {
        const bookingDateTime = new Date(`${b.bookingDate}T${b.bookingTime}:00`);
        return bookingDateTime >= now && b.status !== 'Completed' && b.status !== 'Ready for Pickup';
    });
    
    // Determine completed
    const completedBookings = userBookings.filter(b => b.status === 'Completed' || b.status === 'Ready for Pickup');
    
    // Find the most recently completed booking for the cost summary
    const lastCompleted = completedBookings.sort((a, b) => new Date(b.submissionDate) - new Date(a.submissionDate))[0];

    // 1. Update Summary Cards
    document.getElementById('summary-upcoming-count').textContent = upcomingBookings.length;
    document.getElementById('summary-completed-count').textContent = completedBookings.length;
    document.getElementById('summary-last-cost').textContent = lastCompleted ? `$${lastCompleted.totalPrice.toFixed(2)}` : '$0.00';

    // 2. Render Last 3 Bookings
    const lastBookingsList = document.getElementById('last-bookings-list');
    if (lastBookingsList) {
        lastBookingsList.innerHTML = '';
        const lastThree = userBookings.slice(0, 3);
        
        if (lastThree.length === 0) {
            lastBookingsList.innerHTML = `<div class="alert alert-secondary">You have no booking history yet.</div>`;
            return;
        }

        lastThree.forEach(booking => {
            lastBookingsList.innerHTML += `
                <div class="card mb-2 shadow-sm border-${booking.status === 'Completed' ? 'success' : 'primary'}">
                    <div class="card-body py-2 d-flex justify-content-between align-items-center">
                        <div>
                            <span class="fw-bold me-3">#${booking.id}</span>
                            ${booking.serviceName} - ${new Date(booking.bookingDate).toLocaleDateString()}
                        </div>
                        <div>
                            ${getBookingStatusBadge(booking.status)}
                            <button class="btn btn-sm btn-info ms-2" onclick="viewBookingDetails('${booking.id}')">Details</button>
                        </div>
                    </div>
                </div>
            `;
        });
    }
};


// --- BOOKINGS CONTENT (My Bookings Tab) ---

/**
 * Renders the upcoming and past bookings lists into their respective tabs.
 * This is the replacement for the old monolithic renderUserDashboard in app.js.
 */
const renderBookingsContent = () => {
    if (!loggedInUser) return;
    
    const upcomingList = document.getElementById('upcoming-bookings-list');
    const pastList = document.getElementById('past-bookings-list');
    if (!upcomingList || !pastList) return;

    upcomingList.innerHTML = '';
    pastList.innerHTML = '';
    
    const now = new Date();
    
    const userBookings = bookings.filter(b => b.userId === loggedInUser.id).sort((a, b) => new Date(a.bookingDate + ' ' + a.bookingTime) - new Date(b.bookingDate + ' ' + b.bookingTime));
    
    userBookings.forEach(booking => {
        const bookingDateTime = new Date(`${booking.bookingDate}T${booking.bookingTime}:00`);
        // Check if status implies completion or if the booking time has passed
        const isPast = (bookingDateTime < now && booking.status !== 'Pending' && booking.status !== 'Accepted') || 
                       (booking.status === 'Completed' || booking.status === 'Ready for Pickup');
        
        const bookingCard = `
            <div class="card shadow-sm mb-3">
                <div class="card-body">
                    <div class="row align-items-center">
                        <div class="col-md-4">
                            <h5 class="mb-1 text-primary">#${booking.id} - ${booking.serviceName}</h5>
                            <p class="mb-0 text-muted">${booking.categoryName} | Car: ${booking.carMake} ${booking.carModel}</p>
                        </div>
                        <div class="col-md-3">
                            <p class="mb-0"><i class="bi bi-calendar-event"></i> **Date:** ${new Date(booking.bookingDate).toLocaleDateString()}</p>
                            <p class="mb-0"><i class="bi bi-clock"></i> **Time:** ${booking.bookingTime}</p>
                        </div>
                        <div class="col-md-2 text-center">
                            <p class="mb-0 fw-bold fs-5 text-success">$${booking.totalPrice.toFixed(2)}</p>
                        </div>
                        <div class="col-md-3 text-end">
                            ${getBookingStatusBadge(booking.status)}
                            <div class="mt-2">
                                <button class="btn btn-sm btn-info" onclick="viewBookingDetails('${booking.id}')"><i class="bi bi-eye"></i> View Details</button>
                                <button class="btn btn-sm btn-secondary" onclick="rebookService('${booking.serviceId}', '${booking.categoryName}', '${booking.carMake}', '${booking.carModel}', '${booking.carReg}', '${booking.carColor}', '${booking.carYear}')"><i class="bi bi-arrow-repeat"></i> Re-book</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        if (isPast) {
            pastList.innerHTML += bookingCard;
        } else {
            upcomingList.innerHTML += bookingCard;
        }
    });

    if (upcomingList.innerHTML === '') upcomingList.innerHTML = '<div class="alert alert-info">No upcoming bookings.</div>';
    if (pastList.innerHTML === '') pastList.innerHTML = '<div class="alert alert-secondary">No past bookings.</div>';
};

// Initial calls are handled by the onclick events in index.html and the login logic in app.js