const{z}=require('zod');const id=z.string().regex(/^[a-f\d]{24}$/i);
exports.register=z.object({name:z.string().min(1),email:z.string().email(),password:z.string().min(8)});
exports.login=z.object({email:z.string().email(),password:z.string().min(1)});
exports.account=z.object({name:z.string().min(1),type:z.enum(['cash','savings','current','other']),openingBalance:z.number().default(0)});
exports.tx=z.object({type:z.enum(['income','expense','transfer']),amount:z.number().positive(),description:z.string().min(1),category:z.string().optional(),
method:z.enum(['cash','upi','bank']).default('bank'),app:z.enum(['googlepay','phonepe','paytm','other']).optional(),account:id,toAccount:id.optional(),
date:z.coerce.date().optional(),notes:z.string().optional(),reference:z.string().optional()}).refine(d=>d.type!=='transfer'||d.toAccount,{message:'toAccount required for transfer'});
