import dns from 'node:dns';
import 'dotenv/config';

dns.setServers(['8.8.8.8', '1.1.1.1']);