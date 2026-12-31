
export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response("Alexa GPT is running.", {
        status: 200
      });
    }

    try {
      const alexa = await request.json();

      const requestType = alexa.request?.type;

      if (requestType === "LaunchRequest") {
        return alexaResponse(
          "Szia! Itt vagyok. Miben segíthetek?"
        );
      }

      if (requestType === "SessionEndedRequest") {
        return alexaResponse("");
      }

      if (requestType === "IntentRequest") {
        const intent = alexa.request.intent;
        const intentName = intent?.name;

        if (
          intentName === "AMAZON.StopIntent" ||
          intentName === "AMAZON.CancelIntent"
        ) {
          return alexaResponse("Viszlát!");
        }

        if (intentName === "AMAZON.HelpIntent") {
          return alexaResponse(
            "Kérdezz tőlem bármit magyarul!"
          );
        }

        const slots = intent?.slots || {};
        const question =
          slots.query?.value ||
          slots.question?.value ||
          "";

        if (!question) {
          return alexaResponse(
            "Nem hallottam a kérdést. Mondd el újra!"
          );
        }

        const response = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": `Bearer ${env.GROQ_API_KEY}`
            },
            body: JSON.stringify({
              model: "llama-3.3-70b-versatile",
              messages: [
                {
                  role: "system",
                  content:
                    "Magyarul válaszoló, természetes, segítőkész hangasszisztens vagy. Röviden, érthetően és tudományosan válaszolj."
                },
                {
                  role: "user",
                  content: question
                }
              ],
              temperature: 0.7,
              max_tokens: 500
            })
          }
        );

        if (!response.ok) {
          throw new Error("AI API hiba: " + response.status);
        }

        const data = await response.json();
        const answer =
          data.choices?.[0]?.message?.content ||
          "Most nem sikerült választ kapnom.";

        return alexaResponse(answer);
      }

      return alexaResponse(
        "Ezt a kérést még nem ismerem."
      );

    } catch (error) {
      return alexaResponse(
        "Elnézést, most technikai hiba történt."
      );
    }
  }
};

function alexaResponse(text) {
  return new Response(
    JSON.stringify({
      version: "1.0",
      response: {
        outputSpeech: {
          type: "PlainText",
          text: text
        },
        shouldEndSession: false
      }
    }),
    {
      headers: {
        "Content-Type": "application/json"
      }
    }
  );
}

