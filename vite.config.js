import {defineConfig,loadEnv} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({mode})=>{
  Object.assign(process.env,loadEnv(mode,process.cwd(),''))
  return {plugins:[react(),{
    name:'local-portfolio-api',
    configureServer(server){
      server.middlewares.use('/api/portfolio',async (req,res)=>{
        const {default:handler}=await import('./api/portfolio.js')
        return handler(req,res)
      })
    }
  }],server:{fs:{deny:['.env','.env.*','**/.local/**','**/.git/**','**/server/**','**/api/**','*.pem']}},build:{chunkSizeWarningLimit:750}}
})
