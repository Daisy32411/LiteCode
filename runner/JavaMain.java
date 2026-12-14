import java.io.*;
import java.lang.reflect.Array;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Универсальный исполнитель пользовательских Java-решений.
 * Вызывает методы класса Solution с переданными аргументами.
 */

public class JavaMain {

    record InvocationResult(
            Object answer,
            double runtimeMs,
            String returnType
    ) {}

    // Точка входа Java-исполнителя.
    // Получает информацию о задаче и её аргументы,
    // запускает пользовательское решение и возвращает JSON
    public static void main(String[] commandLineArgs)
            throws IOException, ReflectiveOperationException {

        BufferedReader reader = new BufferedReader(
                new InputStreamReader(System.in, StandardCharsets.UTF_8)
        );

        PrintStream output = System.out;

        output.println("__LITECODE_READY__");
        output.flush();

        String methodName;

        while ((methodName = reader.readLine()) != null) {
            if (methodName.isBlank()) {
                throw new IllegalArgumentException("Method name cannot be blank");
            }

            InvocationResult result = readAndInvoke(methodName, reader);

            Long memoryKb = readPeakMemoryKb();

            String json = "{\"answer\":" + toJson(result.answer())
                    + ",\"runtimeMs\":" + toJson(result.runtimeMs())
                    + ",\"returnType\":" + toJson(result.returnType())
                    + ",\"memoryKb\":" + (memoryKb == null ? "null" : memoryKb.toString())
                    + "}";

            output.println(json);

            output.flush();
        }
    }

    // Вызывает пользовательский метод через Reflection и измеряет время выполнения
    static InvocationResult invokeSolution(
          String methodName,
          Class<?>[] parameterTypes,
          Object[] args,
          Integer resultArgumentIndex
    ) throws ReflectiveOperationException {
        Class<?> solutionClass = Class.forName("Solution");
        Object solution = solutionClass.getDeclaredConstructor().newInstance();

        Method method = solutionClass.getMethod(methodName, parameterTypes);

        long startTime = System.nanoTime();
        Object answer = method.invoke(solution, args);

        double runtimeMs = (System.nanoTime() - startTime) / 1_000_000.0;

        if (resultArgumentIndex != null) {
            answer = args[resultArgumentIndex];
        }

        return new InvocationResult(
                answer,
                runtimeMs,
                method.getReturnType().getTypeName()
        );
    }

    // Преобразует строковое название типа в объект Class
    static Class<?> resolveParameterType(String type) {
        switch (type) {
            case "int":
                return int.class;
            case "int[]":
                return int[].class;
            case "int[][]":
                return int[][].class;
            case "String":
                return String.class;
            case "String[]":
                return String[].class;
            default:
                throw new IllegalArgumentException("Unsupported parameter type: " + type);
        }
    }

    // Преобразует массив названий типов в массив объектов Class
    static Class<?>[] resolveParameterTypes(String[] types) {
        Class<?>[] parameterTypes = new Class<?>[types.length];

        for (int i = 0; i < types.length; i++) {
            parameterTypes[i] = resolveParameterType(types[i]);
        }

        return parameterTypes;
    }

    // Читает очередную обязательную строку входных данных
    static String readRequiredLine(BufferedReader reader) throws IOException {
        String line = reader.readLine();

        if (line == null) {
            throw new IOException("Unexpected end of input");
        }

        return line;
    }

    // Читает размер целочисленного массива и его элементы из входного потока
    static int[] readIntArray(BufferedReader reader) throws IOException {
        int length = Integer.parseInt(readRequiredLine(reader));

        if (length < 0) {
            throw new IllegalArgumentException("Array length cannot be negative");
        }

        int[] numbers = new int[length];

        for (int i = 0; i < length; i++) {
            numbers[i] = Integer.parseInt(readRequiredLine(reader));
        }

        return numbers;
    }

    // Читает строку, закодированную в Base64, и восстанавливает её исходное содержимое
    static String readString(BufferedReader reader) throws IOException {
        String encoded = readRequiredLine(reader);

        byte[] bytes = Base64.getDecoder().decode(encoded);

        return new String(bytes, StandardCharsets.UTF_8);
    }

    // Читает размер строкового массива и декодирует каждый его элемент
    static String[] readStringArray(BufferedReader reader) throws IOException {
        int length = Integer.parseInt(readRequiredLine(reader));

        if (length < 0) {
            throw new IllegalArgumentException("Array length cannot be negative");
        }

        String[] strings = new String[length];

        for (int i = 0; i < length; i++) {
            strings[i] = readString(reader);
        }

        return strings;
    }

    // Читает двумерный целочисленный массив из входного потока
    static int[][] readIntMatrix(BufferedReader reader) throws IOException {
        int rows = Integer.parseInt(readRequiredLine(reader));

        if (rows < 0) {
            throw new IllegalArgumentException("Array length cannot be negative");
        }

        int[][] matrix = new int[rows][];

        for (int i = 0; i < rows; i++) {
            matrix[i] = readIntArray(reader);
        }

        return matrix;
    }

    // Читает один аргумент из входного потока в соответствии с указанным типом данных
    static Object readArgument(
            String type,
            BufferedReader reader
    ) throws IOException {
        switch (type) {
            case "int":
                return Integer.parseInt(readRequiredLine(reader));
            case "int[]":
                return readIntArray(reader);
            case "int[][]":
                return readIntMatrix(reader);
            case "String":
                return readString(reader);
            case "String[]":
                return readStringArray(reader);
            default:
                throw new IllegalArgumentException("Unsupported parameter type: " + type);
        }
    }

    // Читает все аргументы пользовательского метода согласно переданному массиву типов
    static Object[] readArguments(
            String[] types,
            BufferedReader reader
    ) throws IOException {
        Object[] args = new Object[types.length];

        for (int i = 0; i < args.length; i++) {
            args[i] = readArgument(types[i], reader);
        }

        return args;
    }

    // Преобразует Java-строку в корректную JSON-строку, экранируя специальные символы
    static String quoteJson(String value) {
        StringBuilder builder = new StringBuilder(value.length() + 2);

        builder.append('"');

        for (int i = 0; i < value.length(); i++) {
            char c = value.charAt(i);

            if (c == '"' || c == '\\') {
                builder.append('\\').append(c);
            } else if (c < 32 || Character.isSurrogate(c)) {
                builder.append(String.format("\\u%04x", (int) c));
            } else {
                builder.append(c);
            }
        }

        builder.append('"');

        return builder.toString();
    }

    // Преобразует результат пользовательского метода в JSON.
    // Поддерживает числа, строки, логические значения и массивы
    static String toJson(Object value) {
        if (value == null) {
            return "null";
        }

        if (value instanceof String) {
            return quoteJson((String) value);
        }

        if (value instanceof Integer ||
                value instanceof Boolean) {
            return value.toString();
        }

        if (value instanceof Long) {
            return quoteJson(value.toString());
        }

        if (value instanceof Double) {
            double d = (Double) value;
            if (!Double.isFinite(d)) {
                throw new IllegalArgumentException("Non-finite numbers are not supported in JSON");
            }

            return value.toString();
        }

        if (value.getClass().isArray()) {
            StringBuilder builder = new StringBuilder();

            builder.append('[');

            int length = Array.getLength(value);

            for (int i = 0; i < length; i++) {
                if (i > 0) {
                    builder.append(',');
                }

                Object element = Array.get(value, i);

                builder.append(toJson(element));
            }

            builder.append(']');
            return builder.toString();
        }

        throw new IllegalArgumentException("Unsupported result type: " + value.getClass().getName());
    }

    // Читает входные данные одного теста,
    // вызывает пользовательское решение
    // и возвращает результат его выполнения
    static InvocationResult readAndInvoke(
            String methodName,
            BufferedReader reader
    ) throws IOException, ReflectiveOperationException {

        int parameterCount = Integer.parseInt(readRequiredLine(reader));

        if (parameterCount < 0) {
            throw new IllegalArgumentException("Parameter count cannot be negative");
        }

        String[] types = new String[parameterCount];

        for (int i = 0; i < parameterCount; i++) {
            types[i] = readRequiredLine(reader);
        }

        int rawIndex = Integer.parseInt(readRequiredLine(reader));
        if (rawIndex < -1 || rawIndex >= parameterCount) {
            throw new IllegalArgumentException("Invalid result argument index: " + rawIndex);
        }

        Integer resultArgumentIndex = (rawIndex == -1) ? null : rawIndex;

        Class<?>[] parameterTypes = resolveParameterTypes(types);

        Object[] args = readArguments(types, reader);

        PrintStream output = System.out;
        InputStream originalInput = System.in;

        System.setOut(System.err);

        System.setIn(InputStream.nullInputStream());

        try {
            return invokeSolution(
                    methodName,
                    parameterTypes,
                    args,
                    resultArgumentIndex
            );
        } finally {
            System.setOut(output);
            System.setIn(originalInput);
        }
    }

     // Возвращает пиковое потребление памяти Java-процесса
     // в килобайтах. Если измерение недоступно, возвращает null
    static Long readPeakMemoryKb() {

        try (BufferedReader reader = Files.newBufferedReader(
                Path.of("/proc/self/status"),
                StandardCharsets.UTF_8
        )) {

            String line;

            while ((line = reader.readLine()) != null) {
                if (line.startsWith("VmHWM:")) {
                    line = line.substring("VmHWM:".length()).trim();

                    String[] parts = line.split("\\s+");

                    return Long.parseLong(parts[0]);
                }
            }
        } catch (IOException | NumberFormatException ignored) {

        }

        return null;
    }
}
