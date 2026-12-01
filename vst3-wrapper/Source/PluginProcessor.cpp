#include "PluginProcessor.h"
#include "PluginEditor.h"

CompositorAudioProcessor::CompositorAudioProcessor()
    : AudioProcessor (BusesProperties()
        .withOutput ("Output", juce::AudioChannelSet::stereo(), true))
{
}

void CompositorAudioProcessor::prepareToPlay (double, int) {}
void CompositorAudioProcessor::releaseResources() {}

void CompositorAudioProcessor::pushMidiFromUI (uint8_t status, uint8_t d1, uint8_t d2)
{
    int start1 = 0, size1 = 0, start2 = 0, size2 = 0;
    midiFifo.prepareToWrite (1, start1, size1, start2, size2);
    if (size1 > 0)
    {
        midiBuffer[(size_t) start1] = { status, d1, d2 };
        midiFifo.finishedWrite (1);
    }
}

void CompositorAudioProcessor::processBlock (juce::AudioBuffer<float>& buffer,
                                             juce::MidiBuffer& midiMessages)
{
    buffer.clear();

    // Sincronizar BPM, Compás y Play/Stop desde el DAW
    if (auto* ph = getPlayHead())
    {
        if (auto pos = ph->getPosition())
        {
            if (auto bpm = pos->getBpm())
                hostBpm.store (*bpm, std::memory_order_relaxed);
            if (auto ts = pos->getTimeSignature())
            {
                hostTsNum.store (ts->numerator, std::memory_order_relaxed);
                hostTsDen.store (ts->denominator, std::memory_order_relaxed);
            }
            hostPlaying.store (pos->getIsPlaying(), std::memory_order_relaxed);
        }
    }

    // Inyectar eventos MIDI (Ch1 Acordes, Ch2 Melodía, Ch3 Bajo, Ch10 Batería) al bus VST3
    int start1 = 0, size1 = 0, start2 = 0, size2 = 0;
    const int avail = midiFifo.getNumReady();
    if (avail > 0)
    {
        midiFifo.prepareToRead (avail, start1, size1, start2, size2);
        auto emitRange = [&] (int start, int count)
        {
            for (int i = 0; i < count; ++i)
            {
                const auto& m = midiBuffer[(size_t) (start + i)];
                midiMessages.addEvent (juce::MidiMessage (m.status, m.d1, m.d2), 0);
            }
        };
        emitRange (start1, size1);
        emitRange (start2, size2);
        midiFifo.finishedRead (size1 + size2);
    }
}

void CompositorAudioProcessor::setSavedStateJson (const juce::String& json)
{
    const juce::ScopedLock sl (stateLock);
    savedStateJson = json;
}

juce::String CompositorAudioProcessor::getSavedStateJson() const
{
    const juce::ScopedLock sl (stateLock);
    return savedStateJson;
}

void CompositorAudioProcessor::getStateInformation (juce::MemoryBlock& destData)
{
    const auto json = getSavedStateJson();
    juce::MemoryOutputStream mos (destData, false);
    mos.writeString (json);
}

void CompositorAudioProcessor::setStateInformation (const void* data, int sizeInBytes)
{
    juce::MemoryInputStream mis (data, (size_t) sizeInBytes, false);
    setSavedStateJson (mis.readString());
}

juce::AudioProcessorEditor* CompositorAudioProcessor::createEditor()
{
    return new CompositorAudioProcessorEditor (*this);
}

juce::AudioProcessor* JUCE_CALLTYPE createPluginFilter()
{
    return new CompositorAudioProcessor();
}

