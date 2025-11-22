<?php
// In a real application, this file would check if a user is logged in via $_SESSION
// and fetch user-specific data from the database before displaying.

// For this Local Storage simulation, we just provide the HTML structure.
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>👤 Customer Dashboard</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css">
    <link rel="stylesheet" href="styles.css">
</head>
<body class="bg-light">

    <div class="container mt-4 mb-5">
        <h2 class="text-center mb-4 text-primary"><i class="bi bi-person-gear"></i> Your Account Dashboard</h2>
        
        <ul class="nav nav-tabs mb-3" id="dashboardTabs" role="tablist">
            <li class="nav-item" role="presentation"><button class="nav-link active" id="summary-tab" data-bs-toggle="tab" data-bs-target="#summary-content" type="button" role="tab" onclick="renderSummary()">Summary</button></li>
            <li class="nav-item" role="presentation"><button class="nav-link" id="bookings-tab" data-bs-toggle="tab" data-bs-target="#bookings-content" type="button" role="tab" onclick="renderBookingsContent()">My Bookings</button></li>
            <li class="nav-item" role="presentation"><button class="nav-link" id="vehicles-tab" data-bs-toggle="tab" data-bs-target="#vehicles-content" type="button" role="tab" onclick="renderVehicleContent()">My Vehicles</button></li>
            <li class="nav-item" role="presentation"><button class="nav-link" id="profile-tab" data-bs-toggle="tab" data-bs-target="#profile-content" type="button" role="tab" onclick="renderProfileContent()">Profile Info</button></li>
        </ul>

        <div class="tab-content" id="dashboardTabContent">
            
            <div class="tab-pane fade show active" id="summary-content" role="tabpanel">
                <div class="row g-4" id="dashboard-summary-cards">
                    <div class="col-md-4"><div class="card text-white bg-info shadow-sm"><div class="card-body"><h5 class="card-title">Upcoming Bookings</h5><p class="card-text fs-3" id="summary-upcoming-count">0</p></div></div></div>
                    <div class="col-md-4"><div class="card text-white bg-success shadow-sm"><div class="card-body"><h5 class="card-title">Completed Services</h5><p class="card-text fs-3" id="summary-completed-count">0</p></div></div></div>
                    <div class="col-md-4"><div class="card text-white bg-warning shadow-sm"><div class="card-body"><h5 class="card-title">Last Service Cost</h5><p class="card-text fs-3" id="summary-last-cost">$0.00</p></div></div></div>
                </div>
                <h4 class="mt-4">Last 3 Bookings</h4>
                <div id="last-bookings-list"></div>
            </div>
            
            <div class="tab-pane fade" id="bookings-content" role="tabpanel">
                <p class="text-muted">View all your upcoming and past bookings here.</p>
                <ul class="nav nav-tabs mb-3" role="tablist">
                    <li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#upcomings" type="button">Upcoming</button></li>
                    <li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#pasts" type="button">Past</button></li>
                </ul>
                <div class="tab-content">
                    <div class="tab-pane fade show active" id="upcomings" role="tabpanel"><div id="upcoming-bookings-list"></div></div>
                    <div class="tab-pane fade" id="pasts" role="tabpanel"><div id="past-bookings-list"></div></div>
                </div>
            </div>
            
            <div class="tab-pane fade" id="vehicles-content" role="tabpanel">
                <h4 class="mb-3">Your Registered Vehicles</h4>
                <div id="user-vehicles-list" class="row g-4">
                    <p class="text-info">No vehicles found. Vehicles are stored with your bookings.</p>
                </div>
            </div>
            
            <div class="tab-pane fade" id="profile-content" role="tabpanel">
                <div class="card shadow">
                    <div class="card-header bg-primary text-white">Edit Your Information</div>
                    <div class="card-body">
                        <form id="profile-edit-form">
                            <div class="mb-3">
                                <label for="profileName" class="form-label">Full Name</label>
                                <input type="text" class="form-control" id="profileName" required>
                            </div>
                            <div class="mb-3">
                                <label for="profileEmail" class="form-label">Email Address (Read-Only)</label>
                                <input type="email" class="form-control" id="profileEmail" readonly>
                            </div>
                            <div class="mb-3">
                                <label for="profilePhone" class="form-label">Phone Number</label>
                                <input type="tel" class="form-control" id="profilePhone">
                            </div>
                            <div class="mb-3">
                                <label for="profilePassword" class="form-label">Change Password</label>
                                <input type="password" class="form-control" id="profilePassword" placeholder="Leave blank to keep current password">
                            </div>
                            <button type="submit" class="btn btn-success"><i class="bi bi-save"></i> Save Changes</button>
                            <div id="profile-message" class="mt-3"></div>
                        </form>
                    </div>
                </div>
            </div>

        </div>

        <?php include 'modals.html'; // Include modal definitions if using index.html ?>

    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
    <script src="app.js"></script> 
    <script src="user_dashboard.js"></script> 
    
    <script>
        // Check if the user is logged in on page load
        document.addEventListener('DOMContentLoaded', () => {
            const loggedInUser = JSON.parse(localStorage.getItem('loggedInUser'));
            if (!loggedInUser) {
                 alert("You must be logged in to view the dashboard.");
                 window.location.href = 'index.html'; // Redirect to login page
            } else {
                renderSummary(); // Load the default tab data
            }
        });
    </script>
</body>
</html>