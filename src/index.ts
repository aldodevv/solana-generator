import { mnemonicToSeedSync } from "bip39";
import { derivePath } from "ed25519-hd-key";
import { Keypair, Connection, clusterApiUrl } from "@solana/web3.js";
import nacl from 'tweetnacl';
import { green, reset, red } from './ansi-colorcodes';
import data from './data.json';

const wordList: string[] = data.words;

// Generate 12 random words for mnemonic
const generateRandomMnemonic = () => {
    let mnemonicArray = [];
    for (let i = 0; i < 12; i++) {
        const randomIndex: number = Math.floor(Math.random() * wordList.length);
        mnemonicArray.push(wordList[randomIndex] as never);
    }
    return mnemonicArray.join(' ');
};

const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
// Initialize Solana connection
const connection = new Connection(clusterApiUrl("mainnet-beta"), "confirmed");

const generateWalletKeyPairs = async () => {
    let found = false;
    while (!found) {
        const mnemonic = generateRandomMnemonic();
        console.log(`\nGenerated mnemonic: ${green}${mnemonic}${reset}`);
        // console.log(`${red}Ensure this mnemonic is backed up securely. Losing it means losing access to your wallet.${reset}`);
        const seed = mnemonicToSeedSync(mnemonic);
        console.log('Master seed:', seed.toString('hex'));

        // Use first derivation path
        const solanaDerivationPath = `m/44'/501'/0'/0'`;
        const derivedSeed = derivePath(solanaDerivationPath, seed.toString("hex")).key;
        const privateKey = nacl.sign.keyPair.fromSeed(derivedSeed).secretKey;
        const walletAddress = Keypair.fromSecretKey(privateKey).publicKey.toBase58();

        console.log(`Wallet address: ${walletAddress}`);

        // Fetch balance
        try {
            const balance = await connection.getBalance(Keypair.fromSecretKey(privateKey).publicKey);
            console.log(`Balance: ${green}${balance / 1e9} SOL${reset}`); // Convert lamports to SOL

            if (balance > 0) {
                console.log(`${green}Wallet with balance found! Stopping loop.${reset}`);
                found = true;
            }
        } catch (error) {
            console.error(`Error fetching balance for ${walletAddress}:`, error.message);
        }

        await delay(2000);
    }
};

// Start the process
generateWalletKeyPairs();
