#include "PluginEditor.h"
#include "BinaryData.h"

namespace
{
    juce::String getMimeTypeForExt (const juce::String& ext)
    {
        if (ext == ".html")        return "text/html; charset=utf-8";
        if (ext == ".css")         return "text/css; charset=utf-8";
        if (ext == ".js")          return "application/javascript; charset=utf-8";
        if (ext == ".svg")         return "image/svg+xml";
        if (ext == ".webmanifest") return "application/manifest+json";
        if (ext == ".json")        return "application/json";
        return "application/octet-stream";
    }
}

CompositorAudioProcessorEditor::CompositorAudioProcessorEditor (CompositorAudioProcessor& p)
    : AudioProcessorEditor (&p), processor (p)
{
    setResizable (true, true);
    setResizeLimits (900, 620, 2400, 1600);
    setSize (1260, 820);

    auto opts = juce::WebBrowserComponent::Options{}
        .withNativeIntegrationEnabled()
        .withKeepPageLoadedWhenBrowserIsHidden()
        .withResourceProvider ([this] (const juce::String& url) { return getWebResource (url); })
        .withEventListener ("midiOut", [this] (const juce::var& payload)
        {
            if (auto* obj = payload.getDynamicObject())
            {
                const auto st = (uint8_t) (int) obj->getProperty ("status");
                const auto d1 = (uint8_t) (int) obj->getProperty ("d1");
                const auto d2 = (uint8_t) (int) obj->getProperty ("d2");
                processor.pushMidiFromUI (st, d1, d2);
            }
        })
        .withEventListener ("stateChanged", [this] (const juce::var& payload)
        {
            if (auto* obj = payload.getDynamicObject())
                processor.setSavedStateJson (obj->getProperty ("json").toString());
        })
        .withEventListener ("dragMidi", [this] (const juce::var& payload)
        {
            auto* obj = payload.getDynamicObject();
            if (obj == nullptr) return;
            const auto fileName = obj->getProperty ("fileName").toString();
            const auto b64 = obj->getProperty ("base64").toString();

            juce::MemoryOutputStream decoded;
            if (! juce::Base64::convertFromBase64 (decoded, b64)) return;

            const auto tmpDir = juce::File::getSpecialLocation (juce::File::tempDirectory)
                                    .getChildFile ("CompositorV1_MIDI");
            tmpDir.createDirectory();
            const auto outFile = tmpDir.getChildFile (fileName.isNotEmpty() ? fileName : "compositor.mid");
            outFile.replaceWithData (decoded.getData(), decoded.getDataSize());

            // Arrastrar y soltar nativo hacia pistas separadas del DAW
            juce::DragAndDropContainer::performExternalDragDropOfFiles ({ outFile.getFullPathName() }, false);
        });

#if JUCE_WINDOWS
    opts = opts
        .withBackend (juce::WebBrowserComponent::Options::Backend::webview2)
        .withWinWebView2Options (juce::WebBrowserComponent::Options::WinWebView2{}
            .withUserDataFolder (juce::File::getSpecialLocation (juce::File::tempDirectory)
                                     .getChildFile ("CompositorV1_WebView2")));
#endif

    webView = std::make_unique<juce::WebBrowserComponent> (opts);
    addAndMakeVisible (*webView);
    webView->goToURL (juce::WebBrowserComponent::getResourceProviderRoot());

    // Restaurar canción guardada en el proyecto del DAW si existe
    const auto saved = processor.getSavedStateJson();
    if (saved.isNotEmpty())
    {
        juce::Timer::callAfterDelay (900, [safeThis = juce::Component::SafePointer<CompositorAudioProcessorEditor> (this), saved]
        {
            if (safeThis != nullptr && safeThis->webView != nullptr)
            {
                juce::DynamicObject::Ptr obj = new juce::DynamicObject();
                obj->setProperty ("json", saved);
                safeThis->webView->emitEventIfBrowserIsVisible ("loadPluginState", juce::var (obj.get()));
            }
        });
    }

    startTimerHz (15);
}

std::optional<juce::WebBrowserComponent::Resource>
CompositorAudioProcessorEditor::getWebResource (const juce::String& urlPath)
{
    auto clean = urlPath.upToFirstOccurrenceOf ("?", false, false);
    if (clean.isEmpty() || clean == "/") clean = "/index.html";
    const auto relName = clean.trimCharactersAtStart ("/");

    // 1. Modo desarrollo: servir en vivo desde la carpeta del proyecto si existe
    const juce::File devFile = juce::File (COMPOSITOR_DEV_WEB_ROOT).getChildFile (relName);
    if (devFile.existsAsFile())
    {
        juce::MemoryBlock mb;
        if (devFile.loadFileAsData (mb))
        {
            std::vector<std::byte> bytes (mb.getSize());
            std::memcpy (bytes.data(), mb.getData(), mb.getSize());
            return juce::WebBrowserComponent::Resource { std::move (bytes), getMimeTypeForExt (devFile.getFileExtension()) };
        }
    }

    // 2. Modo release: servir desde recursos embebidos en el binario .vst3
    const auto resName = relName.replaceCharacter ('.', '_').replaceCharacter ('-', '_');
    int dataSize = 0;
    if (const auto* ptr = WebAssets::getNamedResource (resName.toRawUTF8(), dataSize))
    {
        std::vector<std::byte> bytes ((size_t) dataSize);
        std::memcpy (bytes.data(), ptr, (size_t) dataSize);
        return juce::WebBrowserComponent::Resource { std::move (bytes), getMimeTypeForExt ("." + relName.fromLastOccurrenceOf (".", false, false)) };
    }

    return std::nullopt;
}

void CompositorAudioProcessorEditor::resized()
{
    if (webView != nullptr)
        webView->setBounds (getLocalBounds());
}

void CompositorAudioProcessorEditor::timerCallback()
{
    const double bpm = processor.hostBpm.load (std::memory_order_relaxed);
    const int num = processor.hostTsNum.load (std::memory_order_relaxed);
    const int den = processor.hostTsDen.load (std::memory_order_relaxed);
    const bool playing = processor.hostPlaying.load (std::memory_order_relaxed);

    if (std::abs (bpm - lastBpm) > 0.1 || num != lastNum || den != lastDen || playing != lastPlaying)
    {
        lastBpm = bpm;
        lastNum = num;
        lastDen = den;
        lastPlaying = playing;

        if (webView != nullptr)
        {
            juce::DynamicObject::Ptr obj = new juce::DynamicObject();
            obj->setProperty ("bpm", bpm);
            obj->setProperty ("timeSig", juce::String (num) + "/" + juce::String (den));
            obj->setProperty ("isPlaying", playing);
            webView->emitEventIfBrowserIsVisible ("hostTransport", juce::var (obj.get()));
        }
    }
}

