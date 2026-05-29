/**
 * Mock Data Generator - Dataverse Compliant
 * Generates 500 sample records for each entity with realistic, varied data
 * Following Dataverse standards: GUIDs, proper lookups, picklist integers
 */

// Generate GUID using crypto API with fallback
function generateGuid(): string {
    // Try crypto.randomUUID() first (modern browsers)
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    
    // Fallback to manual GUID generation
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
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
function randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomElement<T>(array: T[]): T {
    return array[randomInt(0, array.length - 1)];
}

function randomDate(start: Date, end: Date): string {
    const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
    return date.toISOString();
}

function randomMoney(min: number, max: number): number {
    return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

function generateEmail(firstName: string, lastName: string): string {
    const domains = ["example.com", "test.com", "demo.com", "sample.com", "mail.com"];
    const formats = [
        `${firstName.toLowerCase()}.${lastName.toLowerCase()}`,
        `${firstName.toLowerCase()}${lastName.toLowerCase()}`,
        `${firstName.toLowerCase()}${randomInt(1, 999)}`,
        `${firstName.charAt(0).toLowerCase()}${lastName.toLowerCase()}`
    ];
    return `${randomElement(formats)}@${randomElement(domains)}`;
}

function generatePhoneNumber(): string {
    return `555-${String(randomInt(1000, 9999)).padStart(4, '0')}`;
}

// Dataverse lookup format
interface DataverseLookup {
    id: string;
    logicalName: string;
    name: string;
}

function createLookup(id: string, logicalName: string, name: string): DataverseLookup {
    return { id, logicalName, name };
}

// Generate 500 clients
export function generateClients(count: number = 500) {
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
            statecode: 0,
            statuscode: 1
        });
    }
    return clients;
}

// Generate 500 appointments
export function generateAppointments(count: number = 500, clients: any[]) {
    const appointments = [];
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-31');
    
    for (let i = 1; i <= count; i++) {
        const serviceDate = randomDate(startDate, endDate);
        const price = randomMoney(50, 500);
        const appointmentId = generateGuid();
        const client = randomElement(clients);
        
        appointments.push({
            appointmentid: appointmentId,
            brcicls_serviceid: `SRV-${String(randomInt(1000, 9999))}`,
            brcicls_client: createLookup(client.clientid, "clients", client.brcicls_fullname),
            brcicls_dateofservice: serviceDate,
            brcicls_actualprice: price,
            brcicls_paymentstatus: randomInt(1, 3), // Picklist: 1=Pending, 2=Paid, 3=Overdue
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

// Generate 500 payments
export function generatePayments(count: number = 500, appointments: any[]) {
    const payments = [];
    const startDate = new Date('2025-01-01');
    const endDate = new Date('2026-12-31');
    
    for (let i = 1; i <= count; i++) {
        const amountPaid = randomMoney(25, 500);
        const balance = Math.random() > 0.7 ? randomMoney(0, 200) : 0;
        const paymentId = generateGuid();
        const appointment = randomElement(appointments);
        
        payments.push({
            paymentid: paymentId,
            brcicls_name: `Payment ${String(i).padStart(3, '0')}`,
            brcicls_amountpaid: amountPaid,
            brcicls_balance: balance,
            brcicls_paymentdate: randomDate(startDate, endDate),
            brcicls_paymentmethod: randomElement(["Cash", "Credit Card", "Check", "Bank Transfer"]),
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

// Generate all mock data
export function generateAllMockData() {
    console.log("Generating 500 Dataverse-compliant records for each entity...");
    
    const clients = generateClients(500);
    const appointments = generateAppointments(500, clients);
    const payments = generatePayments(500, appointments);
    
    console.log(`Generated ${clients.length} clients (with GUIDs)`);
    console.log(`Generated ${appointments.length} appointments (with client lookups)`);
    console.log(`Generated ${payments.length} payments (with appointment lookups)`);
    
    return {
        clients,
        appointments,
        payments
    };
}

// Export individual datasets
export const mockClients = generateClients(500);
export const mockAppointments = generateAppointments(500, mockClients);
export const mockPayments = generatePayments(500, mockAppointments);

// Made with Bob