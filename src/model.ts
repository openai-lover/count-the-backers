export type Outcome = 'Refundable'|'Hold'|'Graduated'|'New'|'Unknown'
export const WAD=10n**18n
export function classify(usdWad:bigint,bps:bigint,multiplier:bigint,credentials:number,expired:boolean):Outcome{
 if(expired||credentials<15)return 'Refundable'
 if(usdWad<0n||bps<=0n||bps>10000n||multiplier<=0n||credentials>20)return 'Unknown'
 const scaled=usdWad*bps
 return scaled<750n*WAD*multiplier?'Hold':scaled<1500n*WAD*multiplier?'New':'Graduated'
}
export function decideBallot(expected:{root:string;scope:string;message:string;funded:boolean},p:{merkleTreeRoot:string;scope:string;message:string;nullifier:string},verified:boolean,wallet:string,wallets:Set<string>,nullifiers:Set<string>){
 if(!expected.funded||!verified||expected.root!==p.merkleTreeRoot||p.scope!==expected.scope||p.message!==expected.message)return 'Invalid'
 if(wallets.has(wallet)||nullifiers.has(p.nullifier))return 'Already counted'
 wallets.add(wallet);nullifiers.add(p.nullifier)
 return 'Counted'
}
