// Export bounded function inventory and static calls from an authorized program already analyzed in Ghidra.
// @category REX
import ghidra.app.script.GhidraScript;
import ghidra.program.model.listing.Function;
import ghidra.program.model.listing.FunctionIterator;
import java.io.File;
import java.io.PrintWriter;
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
        try(PrintWriter out=new PrintWriter(output,StandardCharsets.UTF_8)) {
            out.println("{\"schemaVersion\":1,\"producer\":\"Ghidra RexExport\",\"truncated\":"+truncated+",\"functions\":[");
            boolean first=true;
            for(Function f:functions.values()) {
                if(!first)out.println(",");
                first=false;out.print("{\"id\":"+quote(f.getEntryPoint().toString())+",\"name\":"+quote(f.getName())+",\"external\":"+f.isExternal()+"}");
            }
            out.println("],\"calls\":[");
            out.println(String.join(",\n",calls));
            out.println("]}");
        }
        println("REX static report exported. Indirect calls and runtime relationships may be missing.");
    }
}
