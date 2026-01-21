
import { QRParser } from "./src/utils/QRParser";

const cases = [
    "TAKA trơn B36 - 150",
    "CR.BT.036.TA|232425",
    "TAKA trơn B36\n232425",
    "TAKA trơn B36\n150"
];

console.log("Testing QR Parsing...");

cases.forEach(c => {
    console.log(`\nInput: "${c.replace(/\n/g, '\\n')}"`);
    console.log(JSON.stringify(QRParser.parse(c), null, 2));
});
