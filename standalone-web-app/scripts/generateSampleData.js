/**
 * Script to generate Dataverse-compliant sample data JSON files
 * Run with: node scripts/generateSampleData.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Generate a GUID (Dataverse standard for IDs)
function generateGuid() {
    return crypto.randomUUID();
}

// Sample data pools for realistic generation
const firstNames = [
    "James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Linda",
    "William", "Barbara", "David", "Elizabeth", "Richard", "Susan", "Joseph", "Jessica",
    "Thomas", "Sarah", "Charles", "Karen", "Christopher", "Nancy", "Daniel", "Lisa",
    "Matthew", "Betty", "Anthony", "Margaret", "Mark", "Sandra", "Donald", "Ashley",
    "Steven", "Kimberly", "Paul", "Emily", "Andrew", "Donna", "Joshua", "Michelle",
    "Kenneth", "Dorothy", "Kevin", "Carol", "Brian", "Amanda", "George", "Melissa",
    "Edward", "Deborah", "Ronald", "Stephanie", "Timothy", "Rebecca", "Jason", "Sharon",
    "Jeffrey", "Laura", "Ryan", "Cynthia", "Jacob", "Kathleen", "Gary", "Amy",
    "Nicholas", "Shirley", "Eric", "Angela", "Jonathan", "Helen", "Stephen", "Anna",
    "Larry", "Brenda", "Justin", "Pamela", "Scott", "Nicole", "Brandon", "Emma",
    "Benjamin", "Samantha", "Samuel", "Katherine", "Raymond", "Christine", "Gregory", "Debra",
    "Frank", "Rachel", "Alexander", "Catherine", "Patrick", "Carolyn", "Raymond", "Janet",
    "Jack", "Ruth", "Dennis", "Maria", "Jerry", "Heather", "Tyler", "Diane",
    "Aaron", "Virginia", "Jose", "Julie", "Adam", "Joyce", "Henry", "Victoria",
    "Nathan", "Olivia", "Douglas", "Kelly", "Zachary", "Christina", "Peter", "Lauren",
    "Kyle", "Joan", "Walter", "Evelyn", "Ethan", "Judith", "Jeremy", "Megan",
    "Harold", "Cheryl", "Keith", "Andrea", "Christian", "Hannah", "Roger", "Martha",
    "Noah", "Jacqueline", "Gerald", "Frances", "Carl", "Gloria", "Terry", "Ann",
    "Sean", "Teresa", "Austin", "Kathryn", "Arthur", "Sara", "Lawrence", "Janice",
    "Jesse", "Jean", "Dylan", "Alice", "Bryan", "Madison", "Joe", "Doris",
    "Jordan", "Abigail", "Billy", "Julia", "Bruce", "Judy", "Albert", "Grace",
    "Willie", "Denise", "Gabriel", "Amber", "Logan", "Marilyn", "Alan", "Beverly",
    "Juan", "Danielle", "Wayne", "Theresa", "Roy", "Sophia", "Ralph", "Marie",
    "Randy", "Diana", "Eugene", "Brittany", "Vincent", "Natalie", "Russell", "Isabella",
    "Elijah", "Charlotte", "Louis", "Rose", "Bobby", "Alexis", "Philip", "Kayla"
];

const lastNames = [
    "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
    "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas",
    "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White",
    "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson", "Walker", "Young",
    "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
    "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell",
    "Carter", "Roberts", "Gomez", "Phillips", "Evans", "Turner", "Diaz", "Parker",
    "Cruz", "Edwards", "Collins", "Reyes", "Stewart", "Morris", "Morales", "Murphy",
    "Cook", "Rogers", "Gutierrez", "Ortiz", "Morgan", "Cooper", "Peterson", "Bailey",
    "Reed", "Kelly", "Howard", "Ramos", "Kim", "Cox", "Ward", "Richardson",
    "Watson", "Brooks", "Chavez", "Wood", "James", "Bennett", "Gray", "Mendoza",
    "Ruiz", "Hughes", "Price", "Alvarez", "Castillo", "Sanders", "Patel", "Myers",
    "Long", "Ross", "Foster", "Jimenez", "Powell", "Jenkins", "Perry", "Russell",
    "Sullivan", "Bell", "Coleman", "Butler", "Henderson", "Barnes", "Gonzales", "Fisher",
    "Vasquez", "Simmons", "Romero", "Jordan", "Patterson", "Alexander", "Hamilton", "Graham",
    "Reynolds", "Griffin", "Wallace", "Moreno", "West", "Cole", "Hayes", "Bryant",
    "Herrera", "Gibson", "Ellis", "Tran", "Medina", "Aguilar", "Stevens", "Murray",
    "Ford", "Castro", "Marshall", "Owens", "Harrison", "Fernandez", "McDonald", "Woods",
    "Washington", "Kennedy", "Wells", "Vargas", "Henry", "Chen", "Freeman", "Webb",
    "Tucker", "Guzman", "Burns", "Crawford", "Olson", "Simpson", "Porter", "Hunter",
    "Gordon", "Mendez", "Silva", "Shaw", "Snyder", "Mason", "Dixon", "Munoz",
    "Hunt", "Hicks", "Holmes", "Palmer", "Wagner", "Black", "Robertson", "Boyd",
    "Rose", "Stone", "Salazar", "Fox", "Warren", "Mills", "Meyer", "Rice",
    "Schmidt", "Garza", "Daniels", "Ferguson", "Nichols", "Stephens", "Soto", "Weaver",
    "Ryan", "Gardner", "Payne", "Grant", "Dunn", "Kelley", "Spencer", "Hawkins"
];

const cities = [
    "Austin", "Dallas", "Houston", "San Antonio", "Fort Worth", "El Paso", "Arlington",
    "Corpus Christi", "Plano", "Laredo", "Lubbock", "Garland", "Irving", "Amarillo",
    "Grand Prairie", "Brownsville", "McKinney", "Frisco", "Pasadena", "Mesquite",
    "Killeen", "McAllen", "Waco", "Carrollton", "Denton", "Midland", "Abilene",
    "Beaumont", "Round Rock", "Odessa", "Wichita Falls", "Richardson", "Lewisville",
    "Tyler", "College Station", "Pearland", "San Angelo", "Allen", "League City",
    "Sugar Land", "Longview", "Edinburg", "Mission", "Bryan", "Baytown", "Pharr",
    "Temple", "Missouri City", "Flower Mound", "Harlingen", "North Richland Hills"
];

const serviceTypes = [
    "Plumbing Repair", "Electrical Service", "HVAC Maintenance", "Appliance Repair",
    "Carpentry Work", "Painting Service", "Landscaping", "Roofing Repair",
    "Flooring Installation", "Window Replacement", "Door Installation", "Drywall Repair",
    "Tile Work", "Cabinet Installation", "Countertop Installation", "Fence Repair",
    "Deck Building", "Gutter Cleaning", "Pressure Washing", "Pool Maintenance",
    "Pest Control", "Lock Service", "Garage Door Repair", "Concrete Work",
    "Insulation Service", "Waterproofing", "Foundation Repair", "Siding Installation"
];

// Utility functions
function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement(array) {
    return array[randomInt(0, array.length - 1)];
}

function randomDate(start, end) {
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return date.toISOString();
}

function randomMoney(min, max) {
    return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function generateEmail(firstName, lastName) {
    const domains = ["example.com", "test.com", "demo.com", "sample.com", "mail.com"];
    const formats = [
        `${firstName.toLowerCase()}.${lastName.toLowerCase()}`,
        `${firstName.toLowerCase()}${lastName.toLowerCase()}`,
        `${firstName.toLowerCase()}${randomInt(1, 999)}`,
        `${firstName.charAt(0).toLowerCase()}${lastName.toLowerCase()}`
    ];
    return `${randomElement(formats)}@${randomElement(domains)}`;
}

function generatePhoneNumber() {
    return `555-${String(randomInt(1000, 9999)).padStart(4, '0')}`;
}

// Dataverse lookup format: { id: "guid", logicalName: "entityname", name: "displayvalue" }
function createLookup(id, logicalName, name) {
    return {
        id: id,
        logicalName: logicalName,
        name: name
    };
}

// Generate 500 clients
function generateClients(count = 500) {
    const clients = [];
    for (let i = 1; i <= count; i++) {
        const firstName = randomElement(firstNames);
        const lastName = randomElement(lastNames);
        const fullName = `${firstName} ${lastName}`;
        const clientId = generateGuid();
        
        clients.push({
            clientid: clientId,
            brcicls_fname: firstName,
            brcicls_lname: lastName,
            brcicls_fullname: fullName,
            EmailAddress: generateEmail(firstName, lastName),
            brcicls_phonenumber: generatePhoneNumber(),
            brcicls_city: randomElement(cities),
            createdon: randomDate(new Date('2024-01-01'), new Date('2025-12-31')),
            modifiedon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            statecode: 0, // Active
            statuscode: 1 // Active
        });
    }
    return clients;
}

// Generate 500 pros (service professionals)
function generatePros(count = 500) {
    const pros = [];
    const ratings = [1, 2, 3]; // Bronze, Silver, Gold
    
    for (let i = 1; i <= count; i++) {
        const firstName = randomElement(firstNames);
        const lastName = randomElement(lastNames);
        const proId = generateGuid();
        
        pros.push({
            proid: proId,
            EmailAddress: generateEmail(firstName, lastName),
            brcicls_phonenumber: generatePhoneNumber(),
            brcicls_rating: randomElement(ratings),
            brcicls_fullname: `${firstName} ${lastName}`,
            brcicls_specialty: randomElement(serviceTypes),
            createdon: randomDate(new Date('2024-01-01'), new Date('2025-12-31')),
            modifiedon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            statecode: 0,
            statuscode: 1
        });
    }
    return pros;
}

// Generate 500 appointments with proper lookups
function generateAppointments(count = 500, clients) {
    const appointments = [];
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-31');
    const paymentStatuses = [1, 2, 3]; // Pending, Paid, Overdue (as integers for picklist)
    
    for (let i = 1; i <= count; i++) {
        const serviceDate = randomDate(startDate, endDate);
        const price = randomMoney(50, 500);
        const appointmentId = generateGuid();
        
        // Select a random client for the lookup
        const client = randomElement(clients);
        
        appointments.push({
            appointmentid: appointmentId,
            brcicls_serviceid: `SRV-${String(randomInt(1000, 9999))}`,
            brcicls_client: createLookup(client.clientid, "clients", client.brcicls_fullname),
            brcicls_dateofservice: serviceDate,
            brcicls_actualprice: price,
            brcicls_paymentstatus: randomElement(paymentStatuses),
            brcicls_servicetype: randomElement(serviceTypes),
            brcicls_duration: randomInt(30, 480),
            brcicls_notes: i % 5 === 0 ? `Service notes for appointment ${i}` : null,
            createdon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            modifiedon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            statecode: 0,
            statuscode: 1
        });
    }
    return appointments;
}

// Generate 500 work orders with proper lookups
function generateWorkOrders(count = 500, appointments, pros) {
    const workorders = [];
    
    for (let i = 1; i <= count; i++) {
        const workorderId = generateGuid();
        const appointment = randomElement(appointments);
        const pro = randomElement(pros);
        const amountDue = randomMoney(50, 600);
        
        workorders.push({
            workorderid: workorderId,
            brcicls_serviceappointment: createLookup(
                appointment.appointmentid,
                "appointments",
                appointment.brcicls_serviceid
            ),
            brcicls_pro: createLookup(pro.proid, "pros", pro.brcicls_fullname),
            brcicls_areacovered: randomInt(100, 5000),
            brcicls_amountdue: amountDue,
            brcicls_status: randomInt(1, 4), // In Progress, Completed, Cancelled, Scheduled
            createdon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            modifiedon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            statecode: 0,
            statuscode: 1
        });
    }
    return workorders;
}

// Generate 500 payments with proper lookups
function generatePayments(count = 500, appointments) {
    const payments = [];
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-31');
    const paymentMethods = ["Cash", "Credit Card", "Check", "Bank Transfer"];
    
    for (let i = 1; i <= count; i++) {
        const amountPaid = randomMoney(25, 500);
        const balance = Math.random() > 0.7 ? randomMoney(0, 200) : 0;
        const paymentId = generateGuid();
        
        // Select a random appointment for the lookup
        const appointment = randomElement(appointments);
        
        payments.push({
            paymentid: paymentId,
            brcicls_name: `Payment ${String(i).padStart(3, '0')}`,
            brcicls_amountpaid: amountPaid,
            brcicls_balance: balance,
            brcicls_paymentdate: randomDate(startDate, endDate),
            brcicls_paymentmethod: randomElement(paymentMethods),
            brcicls_appointment: createLookup(
                appointment.appointmentid,
                "appointments",
                appointment.brcicls_serviceid
            ),
            brcicls_transactionid: `TXN-${String(randomInt(100000, 999999))}`,
            createdon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            modifiedon: randomDate(new Date('2025-01-01'), new Date('2026-05-27')),
            statecode: 0,
            statuscode: 1
        });
    }
    return payments;
}

// Main execution
console.log("Generating Dataverse-compliant sample data with 500 records per entity...");

const clients = generateClients(500);
const pros = generatePros(500);
const appointments = generateAppointments(500, clients);
const workorders = generateWorkOrders(500, appointments, pros);
const payments = generatePayments(500, appointments);

console.log(`Generated ${clients.length} clients`);
console.log(`Generated ${pros.length} pros`);
console.log(`Generated ${appointments.length} appointments`);
console.log(`Generated ${workorders.length} work orders`);
console.log(`Generated ${payments.length} payments`);

// Ensure output directory exists
const outputDir = path.join(__dirname, '../../qa-web-app/src/mocks/sampleData');
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Write JSON files
fs.writeFileSync(
    path.join(outputDir, 'clients.json'),
    JSON.stringify(clients, null, 2)
);

fs.writeFileSync(
    path.join(outputDir, 'pros.json'),
    JSON.stringify(pros, null, 2)
);

fs.writeFileSync(
    path.join(outputDir, 'appointments.json'),
    JSON.stringify(appointments, null, 2)
);

fs.writeFileSync(
    path.join(outputDir, 'workorders.json'),
    JSON.stringify(workorders, null, 2)
);

fs.writeFileSync(
    path.join(outputDir, 'payments.json'),
    JSON.stringify(payments, null, 2)
);

console.log('\nDataverse-compliant JSON files written successfully to qa-web-app/src/mocks/sampleData/');
console.log('- clients.json (with GUIDs)');
console.log('- pros.json (with GUIDs and ratings)');
console.log('- appointments.json (with client lookups)');
console.log('- workorders.json (with appointment and pro lookups)');
console.log('- payments.json (with appointment lookups)');
console.log('\nAll records include:');
console.log('- GUID primary keys');
console.log('- Proper Dataverse lookup format');
console.log('- Picklist values as integers');
console.log('- State/status codes');
console.log('- Created/modified timestamps');

// Made with Bob