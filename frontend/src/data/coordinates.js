// Lat/Lng lookup for states and districts used in Jan Vanni
// State coords = approximate center / capital
// District coords = city center

export const STATE_COORDS = {
  'Haryana':          [29.0588, 76.0856],
  'Delhi':            [28.6139, 77.2090],
  'Maharashtra':      [19.7515, 75.7139],
  'Karnataka':        [15.3173, 75.7139],
  'Gujarat':          [22.2587, 71.1924],
  'Uttar Pradesh':    [26.8467, 80.9462],
  'Tamil Nadu':       [11.1271, 78.6569],
  'West Bengal':      [22.9868, 87.8550],
  'Kerala':           [10.8505, 76.2711],
  'Rajasthan':        [27.0238, 74.2179],
  'Punjab':           [31.1471, 75.3412],
  'Andhra Pradesh':   [15.9129, 79.7400],
  'Bihar':            [25.0961, 85.3131],
  'Madhya Pradesh':   [22.9734, 78.6569],
};

export const DISTRICT_COORDS = {
  // Haryana
  'Gurgaon':    [28.4595, 77.0266],
  'Faridabad':  [28.4089, 77.3178],
  'Panipat':    [29.3909, 76.9635],
  'Ambala':     [30.3782, 76.7767],
  'Karnal':     [29.6857, 76.9905],

  // Delhi
  'North Delhi':  [28.7041, 77.1025],
  'South Delhi':  [28.5355, 77.2100],
  'West Delhi':   [28.6448, 77.0840],
  'East Delhi':   [28.6600, 77.2900],
  'New Delhi':    [28.6139, 77.2090],

  // Maharashtra
  'Mumbai':   [19.0760, 72.8777],
  'Pune':     [18.5204, 73.8567],
  'Nagpur':   [21.1458, 79.0882],
  'Thane':    [19.2183, 72.9781],
  'Nashik':   [19.9975, 73.7898],

  // Karnataka
  'Bangalore Urban': [12.9716, 77.5946],
  'Bangalore Rural': [13.1000, 77.5700],
  'Mysore':          [12.2958, 76.6394],
  'Hubli':           [15.3647, 75.1240],
  'Mangalore':       [12.9141, 74.8560],

  // Gujarat
  'Ahmedabad': [23.0225, 72.5714],
  'Surat':     [21.1702, 72.8311],
  'Vadodara':  [22.3072, 73.1812],
  'Rajkot':    [22.3039, 70.8022],

  // Uttar Pradesh
  'Lucknow':    [26.8467, 80.9462],
  'Noida':      [28.5355, 77.3910],
  'Ghaziabad':  [28.6692, 77.4538],
  'Kanpur':     [26.4499, 80.3319],
  'Agra':       [27.1767, 78.0081],

  // Tamil Nadu
  'Chennai':    [13.0827, 80.2707],
  'Coimbatore': [11.0168, 76.9558],
  'Madurai':    [9.9252,  78.1198],
  'Trichy':     [10.7905, 78.7047],

  // West Bengal
  'Kolkata':    [22.5726, 88.3639],
  'Howrah':     [22.5958, 88.2636],
  'Asansol':    [23.6832, 86.9820],
  'Durgapur':   [23.5204, 87.3119],
  'Siliguri':   [26.7271, 88.3953],

  // Kerala
  'Trivandrum': [8.5241,  76.9366],
  'Kochi':      [9.9312,  76.2673],
  'Kozhikode':  [11.2588, 75.7804],
  'Thrissur':   [10.5276, 76.2144],
  'Kollam':     [8.8932,  76.6141],

  // Rajasthan
  'Jaipur':   [26.9124, 75.7873],
  'Jodhpur':  [26.2389, 73.0243],
  'Udaipur':  [24.5854, 73.7125],
  'Kota':     [25.2138, 75.8648],
  'Ajmer':    [26.4499, 74.6399],

  // Punjab
  'Ludhiana':  [30.9010, 75.8573],
  'Amritsar':  [31.6340, 74.8723],
  'Jalandhar': [31.3260, 75.5762],
  'Patiala':   [30.3398, 76.3869],
  'Bathinda':  [30.2110, 74.9455],

  // Andhra Pradesh
  'Visakhapatnam': [17.6868, 83.2185],
  'Vijayawada':    [16.5062, 80.6480],
  'Guntur':        [16.3067, 80.4365],
  'Nellore':       [14.4426, 79.9865],
  'Tirupati':      [13.6288, 79.4192],

  // Bihar
  'Patna':       [25.5941, 85.1376],
  'Gaya':        [24.7955, 85.0002],
  'Bhagalpur':   [25.2425, 86.9842],
  'Muzaffarpur': [26.1209, 85.3647],
  'Purnia':      [25.7771, 87.4753],

  // Madhya Pradesh
  'Indore':   [22.7196, 75.8577],
  'Bhopal':   [23.2599, 77.4126],
  'Jabalpur': [23.1815, 79.9864],
  'Gwalior':  [26.2183, 78.1828],
  'Ujjain':   [23.1644, 75.7849],
};

/**
 * Get [lat, lng] for a complaint.
 * Tries district first, falls back to state, falls back to India center.
 */
export function getComplaintCoords(complaint) {
  const d = complaint.district;
  const s = complaint.state;
  if (d && DISTRICT_COORDS[d]) return DISTRICT_COORDS[d];
  if (s && STATE_COORDS[s]) return STATE_COORDS[s];
  return [20.5937, 78.9629]; // center of India fallback
}
