// Experimental: export pseudocode for selected functions of an authorized analyzed program.
// @category REX
import ghidra.app.script.GhidraScript;
import ghidra.app.decompiler.DecompInterface;
import ghidra.app.decompiler.DecompileResults;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class RexDecompile extends GhidraScript {
    private String quote(String value) {
        StringBuilder b = new StringBuilder("\"");
        for(int i=0;i<value.length();i++){
            char c=value.charAt(i);
            if(c=='"'||c=='\\') b.append('\\').append(c);
            else if(c<32||Character.isSurrogate(c)) b.append(String.format("\\u%04x",(int)c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
    private String unknown(String id,String reason){
        return "{\"id\":"+quote(id)+",\"status\":\"unknown\",\"reason\":"+quote(reason)+"}";
    }
    @Override public void run() throws Exception {
        if(currentProgram==null)throw new IllegalStateException("Open an authorized analyzed program");
        String[] args=getScriptArgs();
        if(args.length<2||args.length>11)throw new IllegalArgumentException("RexDecompile.java <new-output> <function-id> ... (1-10)");
        Path output=Path.of(args[0]);
        if(Files.exists(output))throw new IllegalArgumentException("Choose a new output");
        Set<String> ids=new LinkedHashSet<>();
        for(int i=1;i<args.length;i++)if(args[i].isEmpty()||args[i].length()>1024||!ids.add(args[i]))throw new IllegalArgumentException("Invalid or duplicate function ID");
        String sha=currentProgram.getExecutableSHA256();
        if(sha==null||!sha.matches("(?i)[0-9a-f]{64}"))throw new IllegalStateException("No executable digest");
        Map<String,Function> found=new HashMap<>();
        FunctionIterator it=currentProgram.getFunctionManager().getFunctions(true);
        int scanned=0;
        while(it.hasNext()&&scanned++<50000&&found.size()<ids.size()){
            monitor.checkCancelled();
            Function f=it.next();
            String id=f.getEntryPoint().toString();
            if(ids.contains(id))found.put(id,f);
        }
        List<String> results=new ArrayList<>();
        int total=0;
        DecompInterface decompiler=new DecompInterface();
        try{
            if(!decompiler.openProgram(currentProgram))throw new IllegalStateException("Decompiler initialization failed");
            for(String id:ids){
                monitor.checkCancelled();
                Function f=found.get(id);
                if(f==null){results.add(unknown(id,"not_found"));continue;}
                if(f.isExternal()){results.add(unknown(id,"external"));continue;}
                DecompileResults result=decompiler.decompileFunction(f,15,monitor);
                monitor.checkCancelled();
                if(!result.decompileCompleted()||result.getDecompiledFunction()==null){
                    results.add(unknown(id,"timeout_or_failure"));continue;
                }
                String code=result.getDecompiledFunction().getC();
                if(code==null||code.trim().isEmpty()){results.add(unknown(id,"timeout_or_failure"));continue;}
                if(code.length()>64000||total+code.length()>256000){results.add(unknown(id,"output_limit"));continue;}
                total+=code.length();
                results.add("{\"id\":"+quote(id)+",\"status\":\"observed\",\"code\":"+quote(code)+"}");
            }
        }finally{decompiler.dispose();}
        monitor.checkCancelled();
        String json="{\"schemaVersion\":1,\"producer\":\"Ghidra RexDecompile\",\"artifactSha256\":"+quote(sha.toLowerCase(Locale.ROOT))+",\"functions\":["+String.join(",",results)+"]}\n";
        Files.writeString(output,json,StandardCharsets.UTF_8,StandardOpenOption.CREATE_NEW,StandardOpenOption.WRITE);
    }
}
