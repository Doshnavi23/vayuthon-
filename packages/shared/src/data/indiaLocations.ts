export interface IndiaState {
  code: string;
  name: string;
  districts: string[];
}

export const INDIA_STATES_AND_UTS: IndiaState[] = [
  {
    code: "AP",
    name: "Andhra Pradesh",
    districts: [
      "Alluri Sitharama Raju", "Anakapalli", "Ananthapuramu", "Annamayya", "Bapatla",
      "Chittoor", "Dr. B.R. Ambedkar Konaseema", "East Godavari", "Eluru", "Guntur",
      "Kakinada", "Krishna", "Kurnool", "Nandyal", "NTR", "Palnadu",
      "Parvathipuram Manyam", "Prakasam", "Sri Potti Sriramulu Nellore", "Sri Sathya Sai",
      "Srikakulam", "Tirupati", "Visakhapatnam", "Vizianagaram", "West Godavari", "YSR"
    ]
  },
  {
    code: "TS",
    name: "Telangana",
    districts: [
      "Adilabad", "Bhadradri Kothagudem", "Hanumakonda", "Hyderabad", "Jagtial",
      "Jangaon", "Jayashankar Bhupalpally", "Jogulamba Gadwal", "Kamareddy", "Karimnagar",
      "Khammam", "Kumuram Bheem Asifabad", "Mahabubabad", "Mahabubnagar", "Mancherial",
      "Medak", "Medchal-Malkajgiri", "Mulugu", "Nagarkurnool", "Nalgonda", "Narayanpet",
      "Nirmal", "Nizamabad", "Peddapalli", "Rajanna Sircilla", "Rangareddy", "Sangareddy",
      "Siddipet", "Suryapet", "Vikarabad", "Wanaparthy", "Warangal", "Yadadri Bhuvanagiri"
    ]
  },
  {
    code: "KA",
    name: "Karnataka",
    districts: [
      "Bagalkot", "Ballari", "Belagavi", "Bengaluru Rural", "Bengaluru Urban", "Bidar",
      "Chamarajanagar", "Chikkaballapur", "Chikkamagaluru", "Chitradurga", "Dakshina Kannada",
      "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar",
      "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga", "Tumakuru",
      "Udupi", "Uttara Kannada", "Vijayanagara", "Vijayapura", "Yadgir"
    ]
  },
  {
    code: "TN",
    name: "Tamil Nadu",
    districts: [
      "Ariyalur", "Chengalpattu", "Chennai", "Coimbatore", "Cuddalore", "Dharmapuri",
      "Dindigul", "Erode", "Kallakurichi", "Kanchipuram", "Kanniyakumari", "Karur",
      "Krishnagiri", "Madurai", "Mayiladuthurai", "Nagapattinam", "Namakkal", "Nilgiris",
      "Perambalur", "Pudukkottai", "Ramanathapuram", "Ranipet", "Salem", "Sivaganga",
      "Tenkasi", "Thanjavur", "Theni", "Thoothukudi", "Tiruchirappalli", "Tirunelveli",
      "Tirupathur", "Tiruppur", "Tiruvallur", "Tiruvannamalai", "Tiruvarur", "Vellore",
      "Viluppuram", "Virudhunagar"
    ]
  },
  {
    code: "MH",
    name: "Maharashtra",
    districts: [
      "Ahmednagar", "Akola", "Amravati", "Aurangabad", "Beed", "Bhandara", "Buldhana",
      "Chandrapur", "Dhule", "Gadchiroli", "Gondia", "Hingoli", "Jalgaon", "Jalna",
      "Kolhapur", "Latur", "Mumbai City", "Mumbai Suburban", "Nagpur", "Nanded",
      "Nandurbar", "Nashik", "Osmanabad", "Palghar", "Parbhani", "Pune", "Raigad",
      "Ratnagiri", "Sangli", "Satara", "Sindhudurg", "Solapur", "Thane", "Wardha",
      "Washim", "Yavatmal"
    ]
  },
  {
    code: "DL",
    name: "Delhi",
    districts: [
      "Central Delhi", "East Delhi", "New Delhi", "North Delhi", "North East Delhi",
      "North West Delhi", "Shahdara", "South Delhi", "South East Delhi", "South West Delhi",
      "West Delhi"
    ]
  },
  { code: "AR", name: "Arunachal Pradesh", districts: ["Itanagar", "Tawang", "Papum Pare"] },
  { code: "AS", name: "Assam", districts: ["Kamrup Metropolitan", "Dibrugarh", "Jorhat", "Cachar"] },
  { code: "BR", name: "Bihar", districts: ["Patna", "Gaya", "Muzaffarpur", "Bhagalpur", "Darbhanga"] },
  { code: "CG", name: "Chhattisgarh", districts: ["Raipur", "Bilaspur", "Durg", "Korba"] },
  { code: "GA", name: "Goa", districts: ["North Goa", "South Goa"] },
  { code: "GJ", name: "Gujarat", districts: ["Ahmedabad", "Surat", "Vadodara", "Rajkot", "Gandhinagar"] },
  { code: "HR", name: "Haryana", districts: ["Gurugram", "Faridabad", "Panipat", "Ambala", "Hisar"] },
  { code: "HP", name: "Himachal Pradesh", districts: ["Shimla", "Kangra", "Mandi", "Solan"] },
  { code: "JH", name: "Jharkhand", districts: ["Ranchi", "East Singhbhum", "Dhanbad", "Bokaro"] },
  { code: "KL", name: "Kerala", districts: ["Thiruvananthapuram", "Ernakulam", "Kozhikode", "Thrissur", "Kottayam"] },
  { code: "MP", name: "Madhya Pradesh", districts: ["Bhopal", "Indore", "Jabalpur", "Gwalior", "Ujjain"] },
  { code: "MN", name: "Manipur", districts: ["Imphal West", "Imphal East", "Thoubal"] },
  { code: "ML", name: "Meghalaya", districts: ["East Khasi Hills", "West Garo Hills"] },
  { code: "MZ", name: "Mizoram", districts: ["Aizawl", "Lunglei"] },
  { code: "NL", name: "Nagaland", districts: ["Kohima", "Dimapur"] },
  { code: "OD", name: "Odisha", districts: ["Khordha", "Cuttack", "Sundargarh", "Ganjam", "Puri"] },
  { code: "PB", name: "Punjab", districts: ["Ludhiana", "Amritsar", "Jalandhar", "Patiala", "SAS Nagar"] },
  { code: "RJ", name: "Rajasthan", districts: ["Jaipur", "Jodhpur", "Udaipur", "Kota", "Ajmer"] },
  { code: "SK", name: "Sikkim", districts: ["Gangtok", "Namchi"] },
  { code: "TR", name: "Tripura", districts: ["West Tripura", "Gomati"] },
  { code: "UP", name: "Uttar Pradesh", districts: ["Lucknow", "Gautam Buddha Nagar", "Ghaziabad", "Kanpur Nagar", "Varanasi", "Prayagraj", "Agra"] },
  { code: "UK", name: "Uttarakhand", districts: ["Dehradun", "Haridwar", "Nainital", "Udham Singh Nagar"] },
  { code: "WB", name: "West Bengal", districts: ["Kolkata", "Howrah", "North 24 Parganas", "Darjeeling", "Paschim Bardhaman"] },
  { code: "AN", name: "Andaman and Nicobar Islands", districts: ["South Andaman", "North and Middle Andaman", "Nicobar"] },
  { code: "CH", name: "Chandigarh", districts: ["Chandigarh"] },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu", districts: ["Daman", "Diu", "Dadra and Nagar Haveli"] },
  { code: "JK", name: "Jammu and Kashmir", districts: ["Srinagar", "Jammu", "Anantnag", "Baramulla"] },
  { code: "LA", name: "Ladakh", districts: ["Leh", "Kargil"] },
  { code: "LD", name: "Lakshadweep", districts: ["Lakshadweep"] },
  { code: "PY", name: "Puducherry", districts: ["Puducherry", "Karaikal", "Mahe", "Yanam"] }
];

export interface CollegeRecord {
  id: string;
  name: string;
  acronym?: string;
  stateCode: string;
  district: string;
  type: "Engineering" | "University" | "Degree" | "Polytechnic";
}

export const SAMPLE_COLLEGES: CollegeRecord[] = [
  { id: "ciet-gnt", name: "Chalapathi Institute of Engineering and Technology", acronym: "CIET", stateCode: "AP", district: "Guntur", type: "Engineering" },
  { id: "rvrjc-gnt", name: "R.V.R. & J.C. College of Engineering", acronym: "RVRJC", stateCode: "AP", district: "Guntur", type: "Engineering" },
  { id: "vignan-gnt", name: "Vignan's Foundation for Science, Technology & Research", acronym: "VFSTR", stateCode: "AP", district: "Guntur", type: "University" },
  { id: "klu-gnt", name: "Koneru Lakshmaiah Education Foundation", acronym: "KLU", stateCode: "AP", district: "Guntur", type: "University" },
  { id: "au-vsp", name: "Andhra University College of Engineering", acronym: "AUCE", stateCode: "AP", district: "Visakhapatnam", type: "Engineering" },
  { id: "gitam-vsp", name: "GITAM (Deemed to be University)", acronym: "GITAM", stateCode: "AP", district: "Visakhapatnam", type: "University" },
  { id: "jntuh-hyd", name: "JNTUH University College of Engineering", acronym: "JNTUH", stateCode: "TS", district: "Hyderabad", type: "Engineering" },
  { id: "cbit-hyd", name: "Chaitanya Bharathi Institute of Technology", acronym: "CBIT", stateCode: "TS", district: "Hyderabad", type: "Engineering" },
  { id: "iiit-hyd", name: "International Institute of Information Technology Hyderabad", acronym: "IIITH", stateCode: "TS", district: "Hyderabad", type: "University" },
  { id: "rvce-blr", name: "R.V. College of Engineering", acronym: "RVCE", stateCode: "KA", district: "Bengaluru Urban", type: "Engineering" },
  { id: "bmsce-blr", name: "B.M.S. College of Engineering", acronym: "BMSCE", stateCode: "KA", district: "Bengaluru Urban", type: "Engineering" },
  { id: "anna-chn", name: "College of Engineering, Guindy (Anna University)", acronym: "CEG", stateCode: "TN", district: "Chennai", type: "Engineering" },
  { id: "coep-pune", name: "COEP Technological University", acronym: "COEP", stateCode: "MH", district: "Pune", type: "University" },
  { id: "dtu-dl", name: "Delhi Technological University", acronym: "DTU", stateCode: "DL", district: "North West Delhi", type: "University" }
];

export const QUALIFICATIONS = [
  "SSC", "Intermediate", "Diploma", "ITI", "B.Tech", "B.E.", "B.Sc", "B.Com",
  "BA", "BCA", "BBA", "M.Tech", "MCA", "MBA", "M.Sc", "PhD", "Other"
] as const;

export const BRANCHES_BY_QUALIFICATION: Record<string, string[]> = {
  "B.Tech": [
    "Computer Science and Engineering",
    "Computer Science and Engineering (Data Science)",
    "Computer Science and Engineering (AI & ML)",
    "Information Technology",
    "Electronics and Communication Engineering",
    "Electrical and Electronics Engineering",
    "Mechanical Engineering",
    "Civil Engineering"
  ],
  "B.E.": [
    "Computer Science and Engineering",
    "Information Science and Engineering",
    "Electronics and Communication Engineering",
    "Mechanical Engineering",
    "Civil Engineering"
  ],
  "Diploma": [
    "Computer Engineering",
    "Electronics and Communication Engineering",
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering"
  ],
  "M.Tech": ["Computer Science", "Data Science", "VLSI Design", "Structural Engineering"],
  "MCA": ["Computer Applications"],
  "MBA": ["Finance", "Marketing", "Human Resources", "Business Analytics", "Operations"]
};
