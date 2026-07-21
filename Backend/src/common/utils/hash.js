import bcrypt from "bcryptjs";

const hashValue = (value) => bcrypt.hash(value, 12);

const compareHash = (value, hash) => bcrypt.compare(value, hash);

export { hashValue, compareHash };
