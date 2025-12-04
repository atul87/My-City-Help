// Clear old cached data and reinitialize with KNP prefix
(function() {
    // Clear old data
    localStorage.removeItem('civic_portal_db');
    console.log('✅ Cache cleared - Reports will now use KNP prefix');
})();
