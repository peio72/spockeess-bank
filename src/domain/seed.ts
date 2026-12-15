import type { Account } from "./account";
import { transferFunds } from "./bank";
import type { Currency } from "./currency";
import type { Cents } from "./money";

/**
 * Demo data the bank starts with.
 *
 * It covers the cases worth seeing in the interface: accented, hyphenated and
 * apostrophe names, owner ids starting with a zero, empty accounts, a one-cent
 * and a very large balance. John and Jane Doe (ids 1 and 2) have round
 * balances and no history: they are the fixtures of the tests.
 */

function open(
  id: string,
  ownerId: string,
  firstName: string,
  lastName: string,
  currency: Currency,
  balance: Cents,
): Account {
  return { id, ownerId, firstName, lastName, currency, balance, transactions: [], updatedAt: null };
}

/** The accounts as they were opened, before any transfer. */
const OPENING_ACCOUNTS: readonly Account[] = [
  open("1", "583920475", "John", "Doe", "USD", 150000),
  open("2", "194752680", "Jane", "Doe", "EUR", 200000),
  open("3", "693143571", "Alice", "Smith", "CHF", 6462),
  open("4", "490800029", "Bob", "Johnson", "CHF", 409210),
  open("5", "836899506", "Charlotte", "Brown", "USD", 2396693),
  open("6", "413107231", "David", "Williams", "AUD", 834479),
  open("7", "162767561", "Emma", "Jones", "USD", 7520525),
  open("8", "924506455", "Francisco", "García-López", "USD", 233812),
  open("9", "842115907", "Grace", "Martinez", "RUB", 0),
  open("10", "585127301", "Henrik", "Sørensen", "EUR", 6217485),
  open("11", "270783970", "Ivy", "Lewis", "USD", 9424),
  open("12", "289196220", "Jack", "O'Connor", "AUD", 479223),
  open("13", "654517272", "Katarzyna", "Wójcik", "EUR", 2246308),
  open("14", "411043719", "Léo", "Dubois", "RUB", 14385044),
  open("15", "541990567", "Mia", "Allen", "CHF", 2145125),
  open("16", "848970435", "Noah", "Young", "EUR", 510830),
  open("17", "075741239", "Olivia", "Hernández", "EUR", 766447),
  open("18", "168834528", "Pavel", "Kuznetsov", "CHF", 1263664),
  open("19", "372457789", "Quinn", "Wright", "RUB", 709087),
  open("20", "190193551", "Rachel", "Lopez", "AUD", 531280),
  open("21", "151389656", "Søren", "Kierkegaard-Holm", "USD", 12542),
  open("22", "875614714", "Tina", "Scott", "USD", 13331),
  open("23", "743382733", "Uma", "Krishnamurthy", "RUB", 1),
  open("24", "537496378", "Vincent", "D'Angelo", "AUD", 5086742),
  open("25", "171808210", "Wendy", "Baker", "EUR", 3670874),
  open("26", "555379304", "Xander", "Gonzalez", "DKK", 526625),
  open("27", "429197817", "Yara", "Nelson", "AUD", 126128),
  open("28", "208669259", "Zoë", "Carter", "AUD", 11492),
  open("29", "404473322", "Aarav", "Mehta", "EUR", 53774),
  open("30", "774610980", "Beatriz", "Pérez", "USD", 6422485),
  open("31", "392153614", "Chloé", "Lefèvre", "CHF", 542566),
  open("32", "851323811", "Dmitri", "Volkov", "CHF", 926232),
  open("33", "842877271", "Élodie", "Marchand", "RUB", 420053),
  open("34", "087810028", "Fatima", "Al-Sayed", "USD", 142597),
  open("35", "219150065", "Giulia", "Romano", "AUD", 4044080),
  open("36", "614460143", "Hannah", "Müller", "CHF", 7224),
  open("37", "656373664", "Ian", "Edwards", "CHF", 26552),
  open("38", "711692025", "Julia", "Collins", "RUB", 585438429),
  open("39", "670224245", "Kenji", "Watanabe", "USD", 10558),
  open("40", "877387863", "Laura", "Sánchez", "RUB", 409857553),
  open("41", "348871182", "Matteo", "Morris", "EUR", 667314),
  open("42", "735770499", "Nina", "Rogers", "CHF", 1536041),
  open("43", "706839346", "Oscar", "Reed", "CHF", 172739),
  open("44", "372067690", "Priya", "Nair", "RUB", 1234567890),
  open("45", "553414843", "Quincy", "Morgan", "USD", 182577),
  open("46", "805711354", "Rita", "Bell", "DKK", 15638580),
  open("47", "873768082", "Sam", "Murphy", "USD", 146386),
  open("48", "188953310", "Tara", "Bailey", "RUB", 55246913),
  open("49", "930700977", "Ulysses", "Rivera", "CHF", 7232958),
  open("50", "757134389", "Valentina", "Cooper", "RUB", 349202770),
  open("51", "087692641", "Wei", "Zhang", "RUB", 13462713),
  open("52", "751202760", "Xenia", "Cox", "CHF", 10146),
  open("53", "498182640", "Yvonne", "Howard", "EUR", 6435501),
  open("54", "805530397", "Zach", "Ward", "CHF", 222817),
  open("55", "877499984", "Ava", "Torres", "RUB", 4583793),
  open("56", "251720131", "Björn", "Petersson", "CHF", 35387),
  open("57", "426328152", "Clara", "Gray", "USD", 0),
  open("58", "551661979", "Dylan", "Ramirez", "EUR", 2517571),
  open("59", "160429329", "Evelyn", "James", "AUD", 264807),
  open("60", "867104479", "Finn", "Watson", "EUR", 55839),
  open("61", "429318744", "Gina", "Brooks", "RUB", 9630420),
  open("62", "527949757", "Hiroshi", "Kelly", "USD", 3269235),
  open("63", "111550146", "Isla", "Sanders", "DKK", 49025),
  open("64", "718724023", "Jakub", "Novák", "AUD", 3722530),
  open("65", "816090842", "Kara", "Bennett", "RUB", 2053900),
  open("66", "447303371", "Liam", "Wood", "AUD", 225295),
  open("67", "878584695", "Molly", "Barnes", "CHF", 1283604),
  open("68", "071378539", "Nathan", "Ross", "EUR", 247484),
  open("69", "193579908", "Olga", "Henderson", "USD", 6913490),
  open("70", "811506918", "Pete", "Coleman", "AUD", 11429),
  open("71", "607615438", "Qiang", "Jenkins", "DKK", 74897),
  open("72", "967242161", "Rose", "Perry", "USD", 1255194),
  open("73", "346156988", "Sean", "Powell", "EUR", 617596),
  open("74", "551436675", "Thuy", "Nguyen", "USD", 5592620),
  open("75", "325406219", "Umar", "Patterson", "CHF", 22037),
  open("76", "805773846", "Victoria", "Hughes", "USD", 21189),
  open("77", "822510832", "Walt", "Flores", "RUB", 261619713),
  open("78", "787162661", "Ximena", "Washington", "CHF", 259945),
  open("79", "187328731", "Yosef", "Butler", "AUD", 1522692),
  open("80", "957628345", "Zara", "Simmons", "CHF", 7719),
  open("81", "465475586", "Adam", "Foster", "CHF", 8879247),
  open("82", "399165991", "Bella", "Rossi", "EUR", 3201894),
  open("83", "492566193", "Carter", "Bryant", "EUR", 717417),
  open("84", "542911800", "Daisy", "Alexander", "RUB", 4943888),
  open("85", "040689274", "Eli", "Russell", "AUD", 7098),
  open("86", "472454531", "Faith", "Griffin", "RUB", 509973785),
  open("87", "185040870", "Gavin", "Diaz", "CHF", 223260),
  open("88", "839646721", "Hazel", "Hayes", "EUR", 38726),
  open("89", "303450162", "Isaac", "Myers", "DKK", 80282),
  open("90", "392504768", "Jenna", "Ford", "USD", 213615),
  open("91", "716811359", "Kyle", "Hamilton", "AUD", 145245),
  open("92", "307194331", "Lila", "Graham", "USD", 27171),
  open("93", "117713499", "Mason", "Sullivan", "RUB", 969644),
  open("94", "333413452", "Nora", "Wallace", "AUD", 1734849),
  open("95", "652470377", "Owen", "Woods", "CHF", 73276),
  open("96", "397343005", "Paige", "Cole", "EUR", 50256),
  open("97", "616428412", "Rafael", "Oliveira-Santos", "AUD", 630584),
  open("98", "881075625", "Riley", "Jordan", "DKK", 889001),
  open("99", "667574538", "Sophia", "Blair", "RUB", 57876797),
  open("100", "205735857", "Tyler", "Armstrong", "USD", 1585503),
];

type SeedTransfer = [date: string, fromId: string, toId: string, amount: Cents, currency: Currency, label: string];

/** Past transfers, oldest first. */
const HISTORY: readonly SeedTransfer[] = [
  ["2026-01-06T08:12:00.000Z", "5", "56", 163500, "USD", "Refund"],
  ["2026-01-07T14:20:00.000Z", "94", "88", 207500, "AUD", ""],
  ["2026-01-08T17:07:00.000Z", "60", "78", 12500, "EUR", "Monthly savings"],
  ["2026-01-09T14:03:00.000Z", "28", "46", 2181, "AUD", ""],
  ["2026-01-10T07:08:00.000Z", "59", "94", 39000, "AUD", "Rent"],
  ["2026-01-10T14:53:00.000Z", "38", "62", 147783000, "RUB", "Gym membership"],
  ["2026-01-12T01:43:00.000Z", "14", "3", 38000, "CHF", "Thank you!"],
  ["2026-01-13T02:33:00.000Z", "97", "65", 3097500, "RUB", "Electricity bill"],
  ["2026-01-14T07:54:00.000Z", "90", "97", 51500, "USD", "Lunch"],
  ["2026-01-15T02:51:00.000Z", "63", "98", 20000, "RUB", ""],
  ["2026-01-16T12:34:00.000Z", "71", "49", 4065, "DKK", "Monthly savings"],
  ["2026-01-17T00:27:00.000Z", "89", "11", 19500, "DKK", "Electricity bill"],
  ["2026-01-17T07:49:00.000Z", "89", "94", 6426, "DKK", "Dinner"],
  ["2026-01-17T14:27:00.000Z", "15", "67", 3464000, "DKK", "Refund"],
  ["2026-01-18T05:16:00.000Z", "38", "55", 19894000, "RUB", "Second-hand bike"],
  ["2026-01-18T22:57:00.000Z", "62", "35", 903000, "AUD", "Groceries"],
  ["2026-01-19T09:47:00.000Z", "17", "65", 58000, "EUR", "Groceries"],
  ["2026-01-19T23:24:00.000Z", "87", "66", 27500, "CHF", "Freelance work"],
  ["2026-01-20T05:49:00.000Z", "86", "72", 142622000, "RUB", "Loan repayment"],
  ["2026-01-21T17:22:00.000Z", "47", "79", 213000, "DKK", "Gym membership"],
  ["2026-01-22T02:50:00.000Z", "42", "58", 275500, "EUR", "Invoice 2041"],
  ["2026-01-22T17:47:00.000Z", "13", "69", 716000, "CHF", "Groceries"],
  ["2026-01-23T12:33:00.000Z", "97", "28", 36000, "AUD", "Second-hand bike"],
  ["2026-01-23T20:08:00.000Z", "88", "31", 25000, "CHF", ""],
  ["2026-01-25T03:56:00.000Z", "55", "36", 4172000, "RUB", ""],
  ["2026-01-25T19:43:00.000Z", "89", "10", 9293, "DKK", ""],
  ["2026-01-26T15:14:00.000Z", "71", "12", 2056, "DKK", "Monthly savings"],
  ["2026-01-27T09:02:00.000Z", "19", "31", 2402, "USD", "Car repair"],
  ["2026-01-28T03:25:00.000Z", "7", "4", 1086500, "USD", "Second-hand bike"],
  ["2026-01-28T20:22:00.000Z", "39", "97", 712, "AUD", "Second-hand bike"],
  ["2026-01-29T05:37:00.000Z", "33", "76", 95500, "RUB", "Electricity bill"],
  ["2026-01-30T07:38:00.000Z", "97", "30", 151000, "AUD", "Tuition"],
  ["2026-01-30T14:44:00.000Z", "78", "69", 68500, "CHF", "Monthly savings"],
  ["2026-01-31T01:39:00.000Z", "25", "53", 745500, "EUR", "Invoice 2041"],
  ["2026-01-31T07:52:00.000Z", "61", "48", 29500, "AUD", "Shared taxi"],
  ["2026-01-31T16:11:00.000Z", "84", "20", 15000, "AUD", "Concert tickets"],
  ["2026-02-02T03:53:00.000Z", "31", "14", 3663500, "RUB", "Refund"],
  ["2026-02-03T02:36:00.000Z", "82", "65", 220500, "EUR", "Tuition"],
  ["2026-02-04T02:08:00.000Z", "90", "97", 43000, "USD", "Gym membership"],
  ["2026-02-04T08:46:00.000Z", "14", "37", 3070500, "RUB", "Car repair"],
  ["2026-02-04T21:59:00.000Z", "51", "48", 35000, "USD", "Wedding gift"],
  ["2026-02-06T01:24:00.000Z", "99", "5", 193000, "USD", "Invoice 2041"],
  ["2026-02-06T19:52:00.000Z", "67", "91", 217000, "AUD", "Refund"],
  ["2026-02-07T02:42:00.000Z", "84", "49", 15500, "AUD", "Birthday gift"],
  ["2026-02-08T06:58:00.000Z", "70", "38", 574, "AUD", "Electricity bill"],
  ["2026-02-09T18:23:00.000Z", "50", "92", 752500, "CHF", "Gym membership"],
  ["2026-02-10T15:47:00.000Z", "63", "25", 929, "EUR", "Gym membership"],
  ["2026-02-11T17:11:00.000Z", "72", "12", 430500, "CHF", ""],
  ["2026-02-13T02:25:00.000Z", "60", "84", 1648, "EUR", "Second-hand bike"],
  ["2026-02-14T09:41:00.000Z", "32", "84", 36000, "CHF", "Wedding gift"],
  ["2026-02-14T21:14:00.000Z", "56", "21", 44000, "USD", "Lunch"],
  ["2026-02-15T15:24:00.000Z", "85", "78", 4478, "DKK", "Gym membership"],
  ["2026-02-17T02:22:00.000Z", "77", "100", 1085000, "USD", "Lunch"],
  ["2026-02-18T03:28:00.000Z", "54", "14", 1856000, "RUB", "Lunch"],
  ["2026-02-19T07:49:00.000Z", "87", "58", 41500, "AUD", "Second-hand bike"],
  ["2026-02-20T12:25:00.000Z", "40", "39", 84225500, "RUB", "Concert tickets"],
  ["2026-02-20T19:33:00.000Z", "35", "4", 855000, "AUD", "Gym membership"],
  ["2026-02-21T08:19:00.000Z", "27", "63", 13000, "AUD", "Wedding gift"],
  ["2026-02-22T18:12:00.000Z", "51", "76", 120500, "DKK", "Wedding gift"],
  ["2026-02-23T13:45:00.000Z", "71", "45", 1925, "USD", "Thank you!"],
];

/**
 * The history is replayed through the real transfer rules rather than stored
 * as ready-made balances and transactions: the seeded balances and histories
 * are consistent by construction, and a transfer the rules refuse fails loudly.
 */
function replay(
  accounts: readonly Account[],
  [date, fromId, toId, amount, currency, label]: SeedTransfer,
  index: number,
) {
  let sequence = 0;
  const result = transferFunds(
    accounts,
    { fromId, toId, amount, currency, label },
    { now: date, newId: () => `seed-${index}-${sequence++}` },
  );
  if (!result.ok) throw new Error(`Seed transfer #${index} was refused: ${result.error}`);
  return result.value;
}

export const SEED_ACCOUNTS: readonly Account[] = HISTORY.reduce(replay, OPENING_ACCOUNTS);
