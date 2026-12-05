namespace Mockly.Infrastructure.Persistence.Seed;

/// Solución de ejemplo ya evaluada, para que el ranking demo muestre código y devoluciones creíbles.
internal sealed record SampleSubmission(string Code, string Summary, string[] Strengths, string[] Improvements);

/// Soluciones de los candidatos de ejemplo del ranking. Las devoluciones son coherentes con los puntajes del seeder.
internal static class SampleSubmissions
{
    /// Código de relleno que usaban las versiones anteriores del seeder.
    public const string LegacyPlaceholderCode = "// código de ejemplo del seeder";

    public static SampleSubmission? ForChallenge(string title) => title switch
    {
        "Paréntesis balanceados" => BalancedParentheses,
        "Invertir un string" => ReverseString,
        "FizzBuzz" => FizzBuzz,
        "Contar palabras" => CountWords,
        "Top clientes por facturación" => TopCustomers,
        "Agrupar por propiedad" => GroupBy,
        _ => null,
    };

    public static readonly SampleSubmission BalancedParentheses = new(
        """
        public static class Validator
        {
            private static readonly Dictionary<char, char> Pairs = new()
            {
                [')'] = '(',
                [']'] = '[',
                ['}'] = '{',
            };

            public static bool IsBalanced(string? expression)
            {
                if (string.IsNullOrEmpty(expression)) return true;

                var stack = new Stack<char>(expression.Length);
                foreach (var c in expression)
                {
                    if (Pairs.ContainsValue(c))
                    {
                        stack.Push(c);
                    }
                    else if (Pairs.TryGetValue(c, out var opening))
                    {
                        if (stack.Count == 0 || stack.Pop() != opening) return false;
                    }
                }

                return stack.Count == 0;
            }
        }
        """,
        "Solución correcta y en O(n) con una pila, que cubre los casos borde principales (null, vacío y cierres sin apertura). El código es claro y usa bien las colecciones de .NET.",
        ["Usa Stack<char> con capacidad inicial y corta apenas detecta un desbalance.", "Mapea cierres con aperturas en un diccionario, fácil de extender a nuevos pares.", "Maneja null y string vacío de forma explícita."],
        ["Pairs.ContainsValue recorre el diccionario en cada carácter: un HashSet de aperturas lo deja en O(1).", "Agregar tests para entradas con caracteres que no son paréntesis."]);

    public static readonly SampleSubmission ReverseString = new(
        """
        public static class Strings
        {
            public static string Reverse(string text)
            {
                string result = "";
                for (int i = text.Length - 1; i >= 0; i--)
                {
                    result += text[i];
                }
                return result;
            }
        }
        """,
        "La solución invierte el texto correctamente y respeta la restricción de no usar Array.Reverse ni LINQ. Pero concatena strings dentro del bucle, lo que la vuelve O(n²) en tiempo y memoria, y no contempla un argumento null.",
        ["Respeta la consigna sin usar métodos prohibidos.", "Recorrido simple y fácil de leer."],
        ["Cada += crea un string nuevo: usar un char[] o StringBuilder lo deja en O(n).", "Validar null con ArgumentNullException.ThrowIfNull(text).", "Considerar pares sustitutos (emojis) si el texto puede incluir Unicode."]);

    public static readonly SampleSubmission FizzBuzz = new(
        """
        public static class Exercises
        {
            public static List<string> FizzBuzz(int n)
            {
                var result = new List<string>();
                for (int i = 1; i <= n; i++)
                {
                    if (i % 15 == 0) result.Add("FizzBuzz");
                    else if (i % 3 == 0) result.Add("Fizz");
                    else if (i % 5 == 0) result.Add("Buzz");
                    else result.Add(i.ToString());
                }
                return result;
            }
        }
        """,
        "Solución correcta y eficiente para todos los casos del enunciado. Es legible, aunque se podría expresar de forma más idiomática y preparar mejor para nuevas reglas.",
        ["Resuelve todos los casos, incluido el múltiplo de 15.", "Recorrido único en O(n)."],
        ["Reservar capacidad con new List<string>(n) para evitar realocaciones.", "Una switch expression con tuplas (i % 3, i % 5) haría la intención más clara.", "Validar n negativo."]);

    public static readonly SampleSubmission CountWords = new(
        """
        import re
        from collections import Counter


        def count_words(text: str) -> dict[str, int]:
            words = re.findall(r"[\w']+", text.lower())
            return dict(Counter(words))
        """,
        "Solución concisa e idiomática que aprovecha Counter y expresiones regulares. Cumple el enunciado, aunque la regex deja pasar algunos casos de puntuación.",
        ["Uso idiomático de collections.Counter.", "Normaliza mayúsculas antes de contar.", "Type hints claros en la firma."],
        ["La regex conserva apóstrofes sueltos ('hola' cuenta distinto que hola).", "Separar la tokenización en una función propia facilitaría testearla."]);

    public static readonly SampleSubmission TopCustomers = new(
        """
        SELECT c.name, c.country, SUM(o.total) AS revenue
        FROM customers c, orders o
        WHERE c.id = o.customer_id
          AND o.created_at >= '2025-01-01'
        GROUP BY c.name, c.country
        ORDER BY revenue DESC
        LIMIT 5;
        """,
        "La consulta devuelve el top 5 por facturación, pero el filtro de fecha no tiene límite superior e incluye pedidos de 2026. Además agrupa por nombre: dos clientes con el mismo nombre y país se sumarían juntos.",
        ["Agregación y ordenamiento correctos para el ranking.", "Alias claros en el resultado."],
        ["Acotar el rango: created_at >= '2025-01-01' AND created_at < '2026-01-01'.", "Usar JOIN explícito en lugar de la coma.", "Agrupar por c.id para no mezclar clientes homónimos."]);

    public static readonly SampleSubmission GroupBy = new(
        """
        export function groupBy<T, K extends keyof T>(
          items: readonly T[],
          key: K,
        ): Record<string, T[]> {
          return items.reduce<Record<string, T[]>>((groups, item) => {
            const value = String(item[key]);
            (groups[value] ??= []).push(item);
            return groups;
          }, {});
        }
        """,
        "Muy buena solución: genérica, tipada con keyof y sin mutar la entrada. Resuelve el caso pedido en una sola pasada.",
        ["Genéricos bien aplicados (K extends keyof T).", "Acepta readonly T[], así no obliga a copiar arrays inmutables.", "Uso prolijo de ??= para inicializar cada grupo."],
        ["String(item[key]) junta valores distintos que se ven igual (1 y \"1\"): un Map<T[K], T[]> los conserva.", "Documentar qué pasa con valores undefined en la clave."]);
}
