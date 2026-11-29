// Export bounded function inventory and static calls from an authorized program already analyzed in Ghidra.
// @category REX
import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.io.File;
import java.io.BufferedWriter;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class RexExport extends GhidraScript {
    private String quote(String value) {
        StringBuilder b = new StringBuilder("\"");
        for (int i=0;i<value.length();i++) {
            char c=value.charAt(i);
            if(c=='"' || c=='\\') b.append('\\').append(c);
            else if(c<32) b.append(String.format("\\u%04x",(int)c));
            else b.append(c);
        }
        return b.append('"').toString();
    }
    @Override public void run() throws Exception {
        if(currentProgram==null) throw new IllegalStateException("Open an authorized analyzed program first");
        String[] args=getScriptArgs();
        File output=args.length>0 ? new File(args[0]) : askFile("Export REX static architecture report","Save");
        if(output.exists()) throw new IllegalStateException("Choose a new output file");
        String sha = currentProgram.getExecutableSHA256();
        if(sha==null || !sha.matches("(?i)[0-9a-f]{64}")) throw new IllegalStateException("Program has no valid executable SHA-256");
        String program = "{\"name\":"+quote(currentProgram.getName())+
            ",\"language\":"+quote(currentProgram.getLanguageID().toString())+
            ",\"format\":"+quote(currentProgram.getExecutableFormat())+
            ",\"sha256\":"+quote(sha.toLowerCase(Locale.ROOT))+"}";
        int maxFunctions=10000,maxCalls=100000;
        Map<String,Function> functions=new LinkedHashMap<>();
        FunctionIterator iterator=currentProgram.getFunctionManager().getFunctions(true);
        while(iterator.hasNext() && functions.size()<maxFunctions) {
            monitor.checkCancelled();
            Function f=iterator.next();functions.put(f.getEntryPoint().toString(),f);
        }
        boolean truncated=iterator.hasNext();
        List<String> calls=new ArrayList<>();
        outer: for(Function f:new ArrayList<>(functions.values())) {
            monitor.checkCancelled();
            for(Function target:f.getCalledFunctions(monitor)) {
                String id=target.getEntryPoint().toString();
                if(!functions.containsKey(id)) {
                    if(functions.size()>=maxFunctions){truncated=true;continue;}
                    functions.put(id,target);
                }
                if(calls.size()>=maxCalls){truncated=true;break outer;}
                calls.add("{\"from\":"+quote(f.getEntryPoint().toString())+",\"to\":"+quote(id)+"}");
            }
        }
        monitor.checkCancelled();
        try(BufferedWriter out=Files.newBufferedWriter(output.toPath(),StandardCharsets.UTF_8,StandardOpenOption.CREATE_NEW,StandardOpenOption.WRITE)) {
            out.write("{\"schemaVersion\":1,\"producer\":\"Ghidra RexExport\",\"program\":"+program+",\"truncated\":"+truncated+",\"functions\":[");
            boolean first=true;
            for(Function f:functions.values()) {
                monitor.checkCancelled();
                if(!first)out.write(",");
                first=false;out.write("{\"id\":"+quote(f.getEntryPoint().toString())+",\"name\":"+quote(f.getName())+",\"external\":"+f.isExternal()+"}");
            }
            out.write("],\"calls\":[");
            out.write(String.join(",\n",calls));
            out.write("]}\n");
        }
        println("REX static report exported. Indirect calls and runtime relationships may be missing.");
    }
}
